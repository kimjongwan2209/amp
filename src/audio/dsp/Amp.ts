import { gainTable } from './gain'
import { ToneStack } from './ToneStack'
import { Cabinet } from './cabinet/Cabinet'
import { NeuralPi } from './NeuralPi'
import type { AmpSettings } from '../types'
import type { Preset } from '../models'
export class Amp {
  private readonly nets: NeuralPi[]
  private readonly levels: number[]
  private readonly tone: ToneStack
  private readonly cabinet: Cabinet
  private readonly ids: string[]
  private inputGain = 1
  private inputInstant: number
  private model: number
  private target = 0
  private fade: number
  private readonly curves: ReturnType<typeof gainTable>[]
  private gain = 50
  private gainInstant: number
  private volume = 1
  private volumeInstant: number
  private mix = 1
  private mixInstant: number
  private dc: number
  constructor(models: Preset[], settings: AmpSettings) {
    this.nets = models.map((model) => new NeuralPi(model.network))
    this.curves = models.map((m) => gainTable(m.id))
    this.levels = models.map((model) => model.level)
    this.ids = models.map((m) => m.id)
    this.tone = new ToneStack(this.ids[settings.model], settings.knobs)
    this.cabinet = new Cabinet(settings.cabinet)
    this.dc = 0
    this.model = settings.model
    this.set(settings)
    this.inputInstant = this.inputGain
    this.gainInstant = this.gain
    this.fade = 1
    this.volumeInstant = this.volume
    this.mixInstant = this.mix
  }
  set({ model, knobs, enabled, inputDb = 0, cabinet }: AmpSettings) {
    this.target = model
    this.mix = enabled ? 1 : 0
    this.gain = Math.max(0, Math.min(100, knobs.gain))
    this.volume = (knobs.master / 50) ** 1.8
    this.inputGain = 10 ** (inputDb / 20)
    this.tone.set(this.ids[model], knobs)
    this.cabinet.set(cabinet)
  }
  process(input: Float32Array, out: Float32Array) {
    const level = this.levels
    let net = this.nets[this.model]
    for (let i = 0; i < out.length; i++) {
      const x = input[i] || 0
      const switching = this.model !== this.target
      // Fade only the amp path. Switching presets must not momentarily bypass MASTER.
      this.fade = switching ? Math.max(0, this.fade - 0.0025) : Math.min(1, this.fade + 0.0025)
      this.mixInstant += Math.min(0.0025, Math.max(-0.0025, this.mix - this.mixInstant))
      if (switching && this.fade === 0) {
        this.model = this.target
        this.gainInstant = this.gain
        net = this.nets[this.model]
        this.dc = 0
      }
      // A full sweep takes ~15 ms. Converge exactly to the requested setting.
      this.gainInstant += Math.max(-0.15, Math.min(0.15, this.gain - this.gainInstant))
      const curve = this.curves[this.model]
      const index = Math.floor(this.gainInstant)
      const lo = curve[index],
        hi = curve[Math.min(index + 1, 100)]
      const t = this.gainInstant - index
      const drive = lo.drive + (hi.drive - lo.drive) * t
      const k = lo.saturation + (hi.saturation - lo.saturation) * t
      const trim = lo.trim + (hi.trim - lo.trim) * t
      this.volumeInstant += (this.volume - this.volumeInstant) * 0.003
      this.inputInstant += 0.004 * (this.inputGain - this.inputInstant)
      let y = net.tick(Math.max(-1, Math.min(1, x * this.inputInstant * drive)))
      this.dc += 0.003 * (y - this.dc)
      y -= this.dc
      if (k > 0.0001) y = Math.tanh(y * k) / k
      y = this.cabinet.tick(this.tone.tick(y))
      y *= level[this.model] * trim * this.volumeInstant * this.fade
      // Keep dry audio untouched. Soft knee near full scale on the amp path.
      if (Math.abs(y) > 0.8) y = Math.sign(y) * (0.8 + 0.19 * Math.tanh((Math.abs(y) - 0.8) / 0.19))
      out[i] = x + (y - x) * this.mixInstant
    }
  }
}
