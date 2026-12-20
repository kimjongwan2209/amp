import { SAMPLE_RATE } from '../types'
export const FORMAT = 'riffroom.neuralpi.v1'
const architecture = {
  model: 'SimpleRNN',
  unit_type: 'LSTM',
  num_layers: 1,
  input_size: 1,
  hidden_size: 20,
  output_size: 1,
  skip: 1,
  bias_fl: true,
} as const
const shapes = {
  'rec.weight_ih_l0': [80, 1],
  'rec.weight_hh_l0': [80, 20],
  'rec.bias_ih_l0': [80],
  'rec.bias_hh_l0': [80],
  'lin.weight': [1, 20],
  'lin.bias': [1],
} as const
export interface Network {
  model_data: typeof architecture
  state_dict: {
    [K in keyof typeof shapes]: (typeof shapes)[K]['length'] extends 2 ? number[][] : number[]
  }
}
export interface Preset {
  format: typeof FORMAT
  id: string
  name: string
  detail: string
  sampleRate: typeof SAMPLE_RATE
  level: number
  network: Network
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
function tensor(value: unknown, shape: readonly number[]): boolean {
  if (!shape.length) return typeof value === 'number' && Number.isFinite(Math.fround(value))
  return (
    Array.isArray(value) &&
    value.length === shape[0] &&
    value.every((x) => tensor(x, shape.slice(1)))
  )
}
export function parsePreset(raw: unknown): Preset {
  if (
    !record(raw) ||
    raw.format !== FORMAT ||
    raw.sampleRate !== SAMPLE_RATE ||
    typeof raw.id !== 'string' ||
    !/^[a-z0-9-]+$/.test(raw.id) ||
    typeof raw.name !== 'string' ||
    !raw.name.trim() ||
    typeof raw.detail !== 'string' ||
    typeof raw.level !== 'number' ||
    !(raw.level > 0 && raw.level <= 4)
  )
    throw Error('모델 형식 또는 출력 레벨을 확인하세요.')
  const net = raw.network
  if (!record(net) || !record(net.model_data) || !record(net.state_dict))
    throw Error('모델 데이터가 없습니다.')
  for (const [key, expected] of Object.entries(architecture)) {
    if (net.model_data[key] !== expected) throw Error('지원하지 않는 LSTM 설정 · ' + key)
  }
  for (const [key, shape] of Object.entries(shapes)) {
    if (!tensor(net.state_dict[key], shape)) throw Error('가중치 크기 또는 값 오류 · ' + key)
  }
  return raw as unknown as Preset
}
