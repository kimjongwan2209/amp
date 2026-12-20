import { SAMPLE_RATE } from '../types'
// Peaking equalizer in transposed direct form II.
export class Band {
  private readonly alpha: number
  private readonly mid: number
  private z1: number
  private z2: number
  private b0 = 1
  private b1 = 0
  private b2 = 0
  private a2 = 0
  constructor(hz: number, q: number) {
    const w = (2 * Math.PI * hz) / SAMPLE_RATE
    this.alpha = Math.sin(w) / (2 * q)
    this.mid = -2 * Math.cos(w)
    this.z1 = this.z2 = 0
  }
  set(knob: number) {
    const a = 10 ** (((knob - 5) * 2.4) / 40)
    const norm = 1 / (1 + this.alpha / a)
    this.b0 = (1 + this.alpha * a) * norm
    this.b1 = this.mid * norm
    this.b2 = (1 - this.alpha * a) * norm
    this.a2 = (1 - this.alpha / a) * norm
  }
  tick(x: number) {
    const y = this.b0 * x + this.z1
    this.z1 = this.b1 * (x - y) + this.z2
    this.z2 = this.b2 * x - this.a2 * y
    return y
  }
}
