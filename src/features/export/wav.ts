import { ChannelAmp } from '../../audio/dsp/ChannelAmp'
import { SAMPLE_RATE as rate, type AmpSettings, type Samples } from '../../audio/types'
import type { Preset } from '../../audio/models'
export interface RenderRequest {
  models: Preset[]
  settings: AmpSettings
  pcm: Samples
  right?: Samples
}
export function renderWav(
  { models, settings, pcm, right }: RenderRequest,
  progress?: (percent: number) => void,
) {
  if (right && right.length !== pcm.length) throw new RangeError('Channel length mismatch')
  const stereo = settings.mode === 'stereo'
  const frameSize = stereo ? 4 : 2
  const amp = settings.enabled ? new ChannelAmp(models, settings) : null
  const buffer = new ArrayBuffer(44 + pcm.length * frameSize)
  const view = new DataView(buffer)
  const u32 = (i: number, n: number) => view.setUint32(i, n, true)
  const u16 = (i: number, n: number) => view.setUint16(i, n, true)
  const text = (i: number, str: string) => {
    for (const c of str) view.setUint8(i++, c.charCodeAt(0))
  }
  text(0, 'RIFF')
  u32(4, buffer.byteLength - 8)
  text(8, 'WAVEfmt ')
  u32(16, 16)
  u16(20, 1)
  u16(22, stereo ? 2 : 1)
  u32(24, rate)
  u32(28, rate * frameSize)
  u16(32, frameSize)
  u16(34, 16)
  text(36, 'data')
  u32(40, pcm.length * frameSize)
  const leftBlock = new Float32Array(rate)
  const rightBlock = new Float32Array(rate)
  const encode = (value: number) => Math.round(32767 * Math.max(-1, Math.min(1, value)))
  for (let i = 0; i < pcm.length; i += rate) {
    const left = pcm.subarray(i, i + rate)
    const other = right?.subarray(i, i + rate)
    const l = leftBlock.subarray(0, left.length)
    const r = rightBlock.subarray(0, left.length)
    if (amp) amp.process(left, other, l, r)
    else {
      l.set(left)
      r.set(other ?? left)
      if (other && !stereo) for (let n = 0; n < left.length; n++) l[n] = (left[n] + other[n]) * 0.5
    }
    for (let n = 0; n < left.length; n++) {
      const frame = 44 + (i + n) * frameSize
      view.setInt16(frame, encode(l[n]), true)
      if (stereo) view.setInt16(frame + 2, encode(r[n]), true)
    }
    progress?.(Math.round(((i + left.length) * 100) / pcm.length))
  }
  return buffer
}
