import { CONTROL_RAMP } from './Ramp'
import { SAMPLE_RATE, type AmpSettings } from '../types'

type Controls = Pick<AmpSettings['knobs'], 'bass' | 'middle' | 'treble'>
const center = { bass: 50, middle: 50, treble: 50 }

// Approximate unloaded FMV networks. Values in ohms and farads. The clean
// profile includes a virtual mid pot. These are not measurements of the amps.
const profiles = {
  princeton: { slope: 100e3, high: 250e-12, low: 100e-9, mid: 47e-9, bass: 250e3, middle: 10e3 },
  mesa: { slope: 100e3, high: 330e-12, low: 100e-9, mid: 22e-9, bass: 250e3, middle: 25e3 },
  soldano: { slope: 47e3, high: 470e-12, low: 22e-9, mid: 22e-9, bass: 1e6, middle: 25e3 },
}
function network(id: string, knobs: Controls) {
  const {
    slope: r,
    high: h,
    low: l,
    mid: c,
    bass,
    middle,
  } = Object.hasOwn(profiles, id) ? profiles[id as keyof typeof profiles] : profiles.mesa
  const t = 250e3
  const b = 1 + bass * (knobs.bass / 100) ** 2
  const m = 1 + (middle * knobs.middle) / 100
  const w = knobs.treble / 100
  // Nodal solution in ascending powers of s. The slope resistor feeds
  // C_low and C_mid. C_high feeds the upper end of the treble pot directly.
  // The bass pot connects the lower treble node to the grounded mid pot.
  const highMid = b * m + b * r + m * r + m * t
  const highLow = (b + m) * (r + t)
  const cubic = b * m * (r + t)
  return {
    // Factor out the common zero at DC before taking the ratio.
    num: [
      c * m + h * (b + m + t * w) + l * (b + m),
      b * c * l * m + c * h * (highMid + r * t * w) + h * l * (highLow + r * t * w),
      c * h * l * (cubic + b * r * t * w),
    ],
    den: [
      1,
      c * (m + r) + h * (b + m + t) + l * (b + m + r),
      c * h * (highMid + r * t) + c * l * b * (m + r) + h * l * (highLow + r * t),
      c * h * l * (cubic + b * r * t),
    ],
  }
}

// Bilinear transform with s = 2 Fs (1-z^-1)/(1+z^-1).
function digital(p: number[]) {
  const k = 2 * SAMPLE_RATE
  const a = p[0],
    b = p[1] * k,
    c = p[2] * k * k
  if (p.length === 3) return [a + b + c, 2 * (a - c), a - b + c, 0]
  const d = p[3] * k ** 3
  return [a + b + c + d, 3 * (a - d) + b - c, 3 * (a + d) - b - c, a - b + c - d]
}

class Section {
  private z1 = 0
  private z2 = 0
  private z3 = 0
  private a: number[]
  private b: number[]
  constructor(num: number[], den: number[]) {
    const scale = 1 / den[0]
    this.a = den.map((v) => v * scale)
    this.b = num.map((v) => v * scale)
  }
  tick(x: number) {
    const y = this.b[0] * x + this.z1
    this.z1 = this.b[1] * x - this.a[1] * y + this.z2
    this.z2 = this.b[2] * x - this.a[2] * y + this.z3
    this.z3 = this.b[3] * x - this.a[3] * y
    return y
  }
  magnitude(hz: number) {
    const w = (2 * Math.PI * hz) / SAMPLE_RATE
    const abs = (p: number[]) =>
      Math.hypot(
        p.reduce((sum, v, n) => sum + v * Math.cos(w * n), 0),
        p.reduce((sum, v, n) => sum + v * Math.sin(w * n), 0),
      )
    return abs(this.b) / abs(this.a)
  }
}

// Apply H(knobs)/H(center) so the capture's original voicing stays intact.
export class ToneCurve {
  private sections: Section[] = []
  constructor(id: string, knobs: Controls) {
    if (knobs.bass === 50 && knobs.middle === 50 && knobs.treble === 50) return
    const ref = network(id, center)
    const eq = network(id, knobs)
    this.sections = [
      new Section(digital(eq.num), digital(ref.num)),
      new Section(digital(ref.den), digital(eq.den)),
    ]
  }
  tick(x: number) {
    if (!this.sections.length) return x
    return this.sections[1].tick(this.sections[0].tick(x))
  }
  db(hz: number) {
    return 20 * Math.log10(this.sections.reduce((g, s) => g * s.magnitude(hz), 1))
  }
}

export class ToneStack {
  private current: ToneCurve
  private next?: ToneCurve
  private pending?: ToneCurve
  private fade = 0
  private key = ''
  constructor(id: string, knobs: Controls) {
    this.current = new ToneCurve(id, knobs)
    this.key = this.signature(id, knobs)
  }
  private signature(id: string, k: Controls) {
    return [id, k.bass, k.middle, k.treble].join('/')
  }
  set(id: string, knobs: Controls) {
    const key = this.signature(id, knobs)
    if (key === this.key) return
    this.key = key
    const curve = new ToneCurve(id, knobs)
    if (this.next) this.pending = curve
    else this.next = curve
  }
  tick(x: number) {
    const y = this.current.tick(x)
    if (!this.next) return y
    const mix = ++this.fade / CONTROL_RAMP
    const out = y + mix * (this.next.tick(x) - y)
    if (mix >= 1) {
      this.current = this.next
      this.next = this.pending
      this.pending = undefined
      this.fade = 0
    }
    return out
  }
}
