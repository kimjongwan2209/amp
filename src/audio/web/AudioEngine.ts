import type { Reading } from '../dsp/InputMeter'
import type { AmpSettings } from '../types'
import { SAMPLE_RATE } from '../types'
import { presets } from '../models'
import processorUrl from './processor.ts?worker&url'
import type { ProcessorOptions, ProcessorUpdate } from './processor'

export type AudioBus = { context: AudioContext; input: AudioWorkletNode; meters: AnalyserNode[] }
export class AudioEngine {
  private context?: AudioContext
  private bus?: AudioBus
  private opening?: Promise<AudioBus>
  private settings: AmpSettings
  private listeners = new Set<(level: Reading) => void>()
  subscribeInput(fn: (level: Reading) => void) {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  onError?: () => void
  constructor(settings: AmpSettings) {
    this.settings = settings
  }

  configure(settings: AmpSettings) {
    const previous = this.settings.cabinet?.impulse
    this.settings = settings
    if (!this.bus) return
    const update: ProcessorUpdate = { ...settings }
    if (settings.cabinet && previous === settings.cabinet.impulse) {
      update.cabinet = { ...settings.cabinet, impulse: undefined }
    }
    this.bus.input.port.postMessage(update)
  }
  get meters() {
    return this.bus?.meters
  }

  async open() {
    if (!this.context) {
      // Ask for the smallest supported hardware buffer, not a fixed delay.
      // Keep the sample rate used to train the recurrent models.
      try {
        this.context = new AudioContext({ sampleRate: SAMPLE_RATE, latencyHint: 0 })
      } catch (error) {
        if (!(
          error instanceof TypeError ||
          error instanceof RangeError ||
          (error instanceof DOMException && error.name === 'NotSupportedError')
        ))
          throw error
        this.context = new AudioContext({ sampleRate: SAMPLE_RATE, latencyHint: 'interactive' })
      }
    }
    const context = this.context
    await context.resume()
    if (this.context !== context) throw Error('Audio session closed')
    return (this.opening ??= this.createBus(context).catch((err) => {
      if (this.context === context) this.opening = undefined
      throw err
    }))
  }
  private async createBus(context: AudioContext) {
    await context.audioWorklet.addModule(processorUrl)
    if (this.context !== context) throw Error('Audio session closed')
    const processorOptions: ProcessorOptions = { presets, settings: this.settings }
    const input = new AudioWorkletNode(context, 'riffroom-amp', {
      channelCountMode: 'clamped-max',
      channelCount: 2,
      outputChannelCount: [2],
      processorOptions,
    })
    input.port.onmessage = ({ data }: MessageEvent<Reading>) => {
      this.listeners.forEach((listener) => listener(data))
    }
    input.connect(context.destination)
    const splitter = context.createChannelSplitter(2)
    input.connect(splitter)
    const meters = [0, 1].map((channel) => {
      const meter = context.createAnalyser()
      meter.fftSize = 512
      splitter.connect(meter, channel)
      return meter
    })
    input.onprocessorerror = () => {
      this.onError?.()
      this.close()
    }
    this.bus = { context, input, meters }
    return this.bus
  }
  close() {
    if (this.bus) {
      this.bus.input.onprocessorerror = null
      this.bus.input.port.close()
      this.bus.input.disconnect()
      this.bus.meters.forEach((m) => m.disconnect())
    }
    void this.context?.close()
    this.bus = undefined
    this.opening = undefined
    this.context = undefined
  }
}
