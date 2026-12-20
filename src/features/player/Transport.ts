import type { AudioBus } from '../../audio/web/AudioEngine'
import { SAMPLE_RATE, type Samples } from '../../audio/types'

// AudioBufferSourceNode is single-use. Keep the playhead on the audio clock across seeks.
export class Transport {
  private source?: AudioBufferSourceNode
  private buffer?: AudioBuffer
  private offset = 0
  private since = 0
  loop = true
  onEnd?: () => void
  position() {
    if (!this.source || !this.buffer) return this.offset
    const time = this.offset + this.source.context.currentTime - this.since
    return this.loop ? time % this.buffer.duration : Math.min(time, this.buffer.duration)
  }
  pause(at = this.position()) {
    if (this.source) {
      this.source.onended = null
      this.source.stop()
      this.source.disconnect()
      this.source = undefined
    }
    this.offset = at
  }
  reset() {
    this.pause(0)
    this.buffer = undefined
  }
  start(bus: AudioBus, pcm: Samples, right?: Samples) {
    if (!this.buffer) {
      this.buffer = bus.context.createBuffer(right ? 2 : 1, pcm.length, SAMPLE_RATE)
      this.buffer.copyToChannel(pcm, 0)
      if (right) this.buffer.copyToChannel(right, 1)
    }
    this.play(bus, this.buffer)
  }
  private play({ context, input }: AudioBus, buffer: AudioBuffer) {
    if (this.offset >= buffer.duration) this.offset = 0
    const source = (this.source = context.createBufferSource())
    source.buffer = buffer
    source.loop = this.loop
    source.connect(input)
    source.onended = () => {
      this.pause(0)
      this.onEnd?.()
    }
    this.since = context.currentTime
    source.start(0, this.offset)
  }
  seek(at: number, bus?: AudioBus) {
    const playing = !!this.source
    this.pause(at)
    if (playing && bus && this.buffer) this.play(bus, this.buffer)
  }
}
