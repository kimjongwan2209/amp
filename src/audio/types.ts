export const SAMPLE_RATE = 44100
export const PARAMETERS = ['gain', 'bass', 'middle', 'treble', 'master'] as const
export type Parameter = (typeof PARAMETERS)[number]
export type ChannelMode = 'mono' | 'stereo'
export interface AmpSettings {
  inputDb?: number
  cabinet?: CabinetSettings
  mode: ChannelMode
  model: number
  enabled: boolean
  // Public controls use 0..100, with 50 as the reference setting.
  knobs: Record<Parameter, number>
}
export type Samples = Float32Array<ArrayBuffer>

export interface CabinetSettings {
  enabled: boolean
  lowCut: number
  highCut: number
  levelDb: number
  impulse: { id: string; name: string; samples: Float32Array }
}
