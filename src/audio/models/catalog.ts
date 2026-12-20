import clean from '../../../models/FenderPrinceton_clean.json?url'
import crunch from '../../../models/MesaBoogieMk2b_Crunch.json?url'
import lead from '../../../models/Soldano_highGain.json?url'
import { SAMPLE_RATE } from '../types'
import { FORMAT, parsePreset, type Preset } from './contract'

// Distribute the captured networks as their original, separate JSON files.
// All gain staging and voicing adjustments are local playback settings.
const bundled = [
  { id: 'princeton', name: 'Princeton Clean', detail: 'Fender Princeton', level: 1.65, url: clean },
  { id: 'mesa', name: 'Mesa Crunch', detail: 'Mesa Boogie Mk II B', level: 0.26, url: crunch },
  { id: 'soldano', name: 'Soldano Lead', detail: 'Soldano High Gain', level: 0.17, url: lead },
]
export const presets: Preset[] = []
export const modelErrors: string[] = []

async function loadNetwork(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) throw Error('Missing model')
  return response.json()
}

export async function loadCatalog(read = loadNetwork) {
  const builtins = await Promise.all(
    bundled.map(async ({ url, ...profile }) => {
      const network = await read(url)
      return parsePreset({ ...profile, network, format: FORMAT, sampleRate: SAMPLE_RATE })
    }),
  )
  presets.splice(0, presets.length, ...builtins)
  modelErrors.length = 0
  // Local experiments must never be published by an ordinary production build.
  if (import.meta.env.DEV) {
    const local = import.meta.glob('../../../models/custom/*.json', { import: 'default' })
    for (const [file, load] of Object.entries(local)) {
      try {
        const preset = parsePreset(await load())
        if (presets.some((p) => p.id === preset.id)) throw Error('중복된 모델 ID')
        presets.push(preset)
      } catch (e) {
        modelErrors.push(file.split('/').pop() + ' · ' + String(e))
      }
    }
  }
}
