export interface Reading {
  peak: number
  rms: number
  frames: number
}

// Measure the source before trim, gain, channel folding or model processing.
// Count frames for calibration time but individual samples for stereo RMS.
export class InputMeter {
  private peak = 0
  private energy = 0
  private samples = 0
  private frames = 0
  measure(left: Float32Array, right?: Float32Array): Reading | undefined {
    for (let i = 0; i < left.length; i++) {
      const l = left[i],
        r = right?.[i] ?? 0
      this.peak = Math.max(this.peak, Math.abs(l), Math.abs(r))
      this.energy += l * l + r * r
    }
    this.samples += left.length * (right ? 2 : 1)
    this.frames += left.length
    if (this.frames < 2048) return
    const reading = {
      peak: this.peak,
      rms: Math.sqrt(this.energy / this.samples),
      frames: this.frames,
    }
    this.reset()
    return reading
  }
  reset() {
    this.peak = this.energy = this.frames = this.samples = 0
  }
}
