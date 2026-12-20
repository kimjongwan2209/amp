import { Amp } from './Amp'
import type { AmpSettings } from '../types'
import type { Preset } from '../models'

// Both playback and WAV export use the same stereo link. The two LSTMs and EQs
// never share history. Fold down after processing to avoid changing the drive.
export class ChannelAmp {
  private readonly left: Amp
  private readonly right: Amp
  private target: number
  private width: number

  constructor(models: Preset[], settings: AmpSettings) {
    this.left = new Amp(models, settings)
    this.right = new Amp(models, settings)
    this.width = this.target = settings.mode === 'stereo' ? 1 : 0
  }

  set(settings: AmpSettings) {
    this.target = settings.mode === 'stereo' ? 1 : 0
    this.left.set(settings)
    this.right.set(settings)
  }

  process(
    left: Float32Array,
    right: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    this.left.process(left, outL)
    if (!right) {
      this.width = this.target
      outR.set(outL)
      return
    }
    this.right.process(right, outR)
    if (this.width === 1 && this.target === 1) return
    for (let i = 0; i < outL.length; i++) {
      this.width += Math.max(-1 / 256, Math.min(1 / 256, this.target - this.width))
      const cross = 0.5 * (1 - this.width) * (outR[i] - outL[i])
      outL[i] += cross
      outR[i] -= cross
    }
  }
}
