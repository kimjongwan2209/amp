import { Cut } from '../../audio/dsp/cabinet/Cabinet'
import { SAMPLE_RATE, type CabinetSettings } from '../../audio/types'

type Impulse = CabinetSettings['impulse']
export const maxTaps = 4096
// Two synthetic impulse responses for auditioning the cabinet section.
function synthetic(
  id: string,
  name: string,
  resonance: number,
  rolloff: number,
  reflection: number,
): Impulse {
  const hp = new Cut(-1, resonance, 1.38)
  const lp = new Cut(1, rolloff, 1.1)
  const top = new Cut(1, rolloff * 1.24)
  const samples = Float32Array.from({ length: 2048 }, (_, i) => {
    const x = i === 0 ? 0.74 : i === reflection ? -0.16 : i === 2 * reflection ? 0.07 : 0
    return top.tick(lp.tick(hp.tick(x)))
  })
  return { id, name, samples }
}
export const speakers = [
  synthetic('open', '1×12 Open', 112, 4650, 16),
  synthetic('closed', '4×12 Closed', 84, 3350, 27),
]
export const defaultCabinet: CabinetSettings = {
  enabled: false,
  lowCut: 75,
  highCut: 7800,
  levelDb: 0,
  impulse: speakers[0],
}

export function prepareImpulse(data: Float32Array) {
  let peak = 0
  for (const x of data) peak = Math.max(peak, Math.abs(x))
  if (!Number.isFinite(peak) || peak < 1e-7) throw Error('IR에 유효한 신호가 없습니다.')
  const start = data.findIndex((x) => Math.abs(x) > peak * 0.001)
  const samples = data.slice(start, start + maxTaps)
  if (start + maxTaps < data.length) {
    for (let i = 0; i < 128; i++) samples[maxTaps - 1 - i] *= i / 128
  }
  // Reference the strongest sampled frequency response to unity. Normalizing
  // individual taps instead would make long, resonant IRs unexpectedly loud.
  let maxGain = 0
  for (let i = 0; i <= 160; i++) {
    const w = (2 * Math.PI * (30 * 600 ** (i / 160))) / SAMPLE_RATE
    const k = 2 * Math.cos(w)
    let a = 0,
      b = 0
    for (const x of samples) {
      const y = x + k * a - b
      b = a
      a = y
    }
    maxGain = Math.max(maxGain, Math.sqrt(Math.max(0, a * a + b * b - k * a * b)))
  }
  if (!Number.isFinite(maxGain) || maxGain < 1e-7) throw Error('사용 가능한 IR 구간이 없습니다.')
  return samples.map((x) => x / maxGain)
}

let serial = 0
export async function readImpulse(file: File): Promise<Impulse> {
  if (file.size > 4 * 1024 * 1024) throw Error('4 MB 이하의 WAV IR을 선택하세요.')
  const data = await file.arrayBuffer()
  const marker = (i: number) => String.fromCharCode(...new Uint8Array(data, i, 4))
  if (data.byteLength < 44 || marker(0) !== 'RIFF' || marker(8) !== 'WAVE')
    throw Error('WAV IR 파일을 선택하세요.')
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE)
  const decoded = await decoder.decodeAudioData(data).catch(() => {
    throw Error('WAV IR을 읽을 수 없습니다.')
  })
  if (decoded.duration > 2 || decoded.numberOfChannels > 2)
    throw Error('2초 이하의 모노 또는 스테레오 IR을 사용하세요.')
  // Use one speaker response on both independent channels. Downmixing
  // opposite-phase stereo microphones could erase the impulse.
  return {
    id: 'file-' + ++serial,
    name: file.name,
    samples: prepareImpulse(decoded.getChannelData(0)),
  }
}
