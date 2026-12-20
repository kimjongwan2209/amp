// Interpolate control values, not samples. New targets replace any unfinished
// ramp and start at the current value, avoiding clicks and queued moves.
export const CONTROL_RAMP = 128

export class Ramp {
  private remaining = 0
  private step = 0
  private target: number
  constructor(private value: number) {
    this.target = value
  }
  set(target: number) {
    if (target === this.target) return
    this.target = target
    this.remaining = CONTROL_RAMP
    this.step = (target - this.value) / CONTROL_RAMP
  }
  finish() {
    this.remaining = 0
    this.value = this.target
  }
  tick() {
    if (this.remaining > 0) {
      this.value = --this.remaining === 0 ? this.target : this.value + this.step
    }
    return this.value
  }
}
