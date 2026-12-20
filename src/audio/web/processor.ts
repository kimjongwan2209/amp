import { InputMeter } from '../dsp/InputMeter'
import { ChannelAmp } from '../dsp/ChannelAmp'
import type { AmpSettings, CabinetSettings } from '../types'
import type { Preset } from '../models'

// The message port preserves order. Reuse the previous IR across knob events.
export type ProcessorUpdate = Omit<AmpSettings, 'cabinet'> & {
  cabinet?: Omit<CabinetSettings, 'impulse'> & { impulse?: CabinetSettings['impulse'] }
}

export interface ProcessorOptions {
  presets: Preset[]
  settings: AmpSettings
}

// AudioWorkletGlobalScope is separate from the DOM and dedicated worker globals.
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, ctor: typeof Processor): void

class Processor extends AudioWorkletProcessor {
  private readonly meter = new InputMeter()
  private readonly amp: ChannelAmp
  private pending?: AmpSettings
  constructor({ processorOptions }: { processorOptions: ProcessorOptions }) {
    super()
    this.amp = new ChannelAmp(processorOptions.presets, processorOptions.settings)
    let impulse = processorOptions.settings.cabinet?.impulse
    this.port.onmessage = ({ data }: MessageEvent<ProcessorUpdate>) => {
      const { cabinet, ...settings } = data
      if (cabinet?.impulse) impulse = cabinet.impulse
      this.pending = {
        ...settings,
        cabinet: cabinet && impulse ? { ...cabinet, impulse } : undefined,
      }
    }
  }
  process(inputs: Float32Array[][], outputs: Float32Array[][]) {
    // Apply the latest drag position before this block's first sample.
    if (this.pending) {
      this.amp.set(this.pending)
      this.pending = undefined
    }
    const [left, right] = inputs[0]
    if (left) {
      const reading = this.meter.measure(left, right)
      if (reading) this.port.postMessage(reading)
      this.amp.process(left, right, outputs[0][0], outputs[0][1])
    } else this.meter.reset()
    return true
  }
}
registerProcessor('riffroom-amp', Processor)
