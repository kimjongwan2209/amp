import { SAMPLE_RATE, type CabinetSettings } from '../../types'
import { Convolver } from './Convolver'

// Second-order high/low pass. Store input/output samples so a cutoff change
// keeps the same physical history.
export class Cut {
  private x1 = 0
  private x2 = 0
  private y1 = 0
  private y2 = 0
  private b = 0
  private a1 = 0
  private a2 = 0
  constructor(
    private sign: 1 | -1,
    hz: number,
    q?: number,
  ) {
    this.set(hz, q)
  }
  set(hz: number, q = Math.SQRT1_2) {
    const w = (2 * Math.PI * hz) / SAMPLE_RATE
    const c = Math.cos(w),
      alpha = Math.sin(w) / (2 * q)
    const norm = 1 / (1 + alpha)
    this.b = (1 - this.sign * c) * 0.5 * norm
    this.a1 = -2 * c * norm
    this.a2 = (1 - alpha) * norm
  }
  tick(x: number) {
    const y =
      this.b * (x + 2 * this.sign * this.x1 + this.x2) - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

class Speaker {
  private convolution: Convolver
  private low: Cut
  private high: Cut
  private gain: number
  private target: number
  constructor(settings: CabinetSettings) {
    this.convolution = new Convolver(settings.impulse.samples)
    this.low = new Cut(-1, settings.lowCut)
    this.high = new Cut(1, settings.highCut)
    this.target = this.gain = 10 ** (settings.levelDb / 20)
  }
  update(settings: CabinetSettings) {
    this.low.set(settings.lowCut)
    this.high.set(settings.highCut)
    this.target = 10 ** (settings.levelDb / 20)
  }
  tick(x: number) {
    this.gain += 0.004 * (this.target - this.gain)
    return this.gain * this.high.tick(this.low.tick(this.convolution.tick(x)))
  }
}

export class Cabinet {
  private active?: Speaker
  private previous?: Speaker
  private id?: string
  private fade = 1
  constructor(settings?: CabinetSettings) {
    this.set(settings)
    this.fade = 1
  }
  set(settings?: CabinetSettings) {
    const id = settings?.enabled ? settings.impulse.id : undefined
    if (id === this.id) {
      if (settings) this.active?.update(settings)
      return
    }
    this.previous = this.active
    this.active = settings?.enabled ? new Speaker(settings) : undefined
    this.id = id
    this.fade = 0
  }
  tick(x: number) {
    const y = this.active ? this.active.tick(x) : x
    if (this.fade === 1) return y
    const old = this.previous ? this.previous.tick(x) : x
    this.fade += 1 / 512
    if (this.fade === 1) this.previous = undefined
    return old + (y - old) * this.fade
  }
}
