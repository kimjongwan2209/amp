import { SAMPLE_RATE, type Samples } from '../../audio/types'
import demoUrl from '../../assets/riff.wav'

export type Track = {
  name: string
  demo: boolean
  credits?: ArrayBuffer
  pcm: Samples
  right?: Samples
}
export async function decodeTrack(data: ArrayBuffer, name: string, demo = false): Promise<Track> {
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE)
  const decoded = await decoder.decodeAudioData(data)
  if (decoded.duration > 300 || !decoded.length) throw new RangeError()
  return {
    name,
    demo,
    pcm: decoded.getChannelData(0).slice(),
    right: decoded.numberOfChannels > 1 ? decoded.getChannelData(1).slice() : undefined,
  }
}
export async function loadDemo(signal: AbortSignal) {
  const response = await fetch(demoUrl, { signal })
  if (!response.ok) throw Error('Missing demo')
  // The bundled sample is canonical mono PCM16. Preserve the original 1/32768
  // scale on both halves of the waveform instead of browser-specific normalization.
  const wav = await response.arrayBuffer()
  const dataSize = new DataView(wav).getUint32(40, true)
  const credits = wav.slice(44 + dataSize)
  const pcm = Float32Array.from(new Int16Array(wav, 44, dataSize / 2), (n) => n / 32768)
  return { name: 'Midnight Riff', demo: true, credits, pcm }
}
export async function loadFile(file: File) {
  if (file.size > 100 * 1024 * 1024) throw new RangeError()
  return decodeTrack(await file.arrayBuffer(), file.name)
}
