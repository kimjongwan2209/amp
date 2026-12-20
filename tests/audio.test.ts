import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { Amp } from '../src/audio/dsp/Amp'
import { presets } from '../src/audio/models'
import { parsePreset } from '../src/audio/models/contract'
import { renderWav } from '../src/features/export/wav'
import { parsePercent } from '../src/shared/lib/numbers'
import { SAMPLE_RATE } from '../src/audio/types'

const raw = readFileSync('src/assets/riff.wav')
const input = Float32Array.from(
  new Int16Array(raw.buffer, raw.byteOffset + 44, SAMPLE_RATE),
  (x) => x / 32768,
)
const defaults = {
  mode: 'mono' as const,
  model: 1,
  enabled: true,
  knobs: { gain: 50, bass: 50, middle: 50, treble: 50, master: 50 },
}
const rms = (x: Float32Array) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length)
describe('amp', () => {
  it('preserves dry samples and the source during WAV encoding', () => {
    const output = new Float32Array(input.length)
    const settings = { ...defaults, enabled: false }
    new Amp(presets, settings).process(input, output)
    expect(output.every((v, i) => v === input[i])).toBe(true)
    const encoded = renderWav({ models: presets, settings: defaults, pcm: output })
    expect(output.every((v, i) => v === input[i])).toBe(true)
    expect(new DataView(encoded).getUint32(24, true)).toBe(SAMPLE_RATE)
    expect(encoded.byteLength).toBe(input.length * 2 + 44)
  })
  it.each([0, 1, 2])('matches across audio blocks and returns to silence for %i', (model) => {
    const amp = new Amp(presets, { ...defaults, model })
    const output = new Float32Array(input.length)
    const expected = output.slice()
    new Amp(presets, { ...defaults, model }).process(input, expected)
    for (let i = 0; i < input.length; i += 128)
      amp.process(input.subarray(i, i + 128), output.subarray(i, i + 128))
    expect(output.every((v, i) => v === expected[i] && Math.abs(v) <= 1)).toBe(true)
    expect(rms(output)).toBeGreaterThan(0.005)
    amp.process(new Float32Array(input.length), output)
    expect(rms(output.subarray(SAMPLE_RATE / 2))).toBeLessThan(0.0001)
  })
  it('keeps master zero through a preset switch', () => {
    const settings = { ...defaults, knobs: { ...defaults.knobs, master: 0 } }
    const output = new Float32Array(2048)
    const amp = new Amp(presets, settings)
    amp.set({ ...settings, model: 2 })
    amp.process(input, output)
    expect(rms(output)).toBe(0)
  })
})
describe('model contract', () => {
  it('rejects an incorrect version, rate, dimensions and nonfinite weights', () => {
    const model = structuredClone(presets[0])
    expect(() => parsePreset({ ...model, format: 'unknown' })).toThrow()
    expect(() => parsePreset({ ...model, sampleRate: 48000 })).toThrow()
    const row = model.network.state_dict['rec.weight_hh_l0'][0]
    row[0] = NaN
    expect(() => parsePreset(model)).toThrow()
    row.shift()
    expect(() => parsePreset(model)).toThrow()
  })
})
it('accepts only integers from 0 to 100', () => {
  for (const bad of ['-1', '101', '2.5', '', '1e2', '+9']) expect(parsePercent(bad)).toBeNull()
  for (const valid of ['0', '50', '100']) expect(parsePercent(valid)).toBe(Number(valid))
})

describe('gain response', () => {
  it.each([0, 1, 2])('increases harmonic content and preserves headroom on preset %i', (model) => {
    const sine = Float32Array.from(
      { length: 13230 },
      (_, i) => 0.06 * Math.sin((i * 220 * 2 * Math.PI) / SAMPLE_RATE),
    )
    function harmonics(gain: number) {
      const output = new Float32Array(sine.length)
      new Amp(presets, { ...defaults, model, knobs: { ...defaults.knobs, gain } }).process(
        sine,
        output,
      )
      expect(output.every((s) => Number.isFinite(s) && Math.abs(s) <= 1)).toBe(true)
      const part = output.subarray(4410)
      const project = (f: (n: number) => number) =>
        part.reduce((acc, x, i) => acc + x * f((i * 220 * 2 * Math.PI) / SAMPLE_RATE), 0) /
        part.length
      const fundamental = 2 * (project(Math.sin) ** 2 + project(Math.cos) ** 2)
      return Math.sqrt(Math.max(0, rms(part) ** 2 / fundamental - 1))
    }
    const low = harmonics(20),
      middle = harmonics(50),
      high = harmonics(90)
    expect(middle).toBeGreaterThan(low)
    expect(high).toBeGreaterThan(middle)
  })
})

describe('channel routing', () => {
  const stereo = { ...defaults, mode: 'stereo' as const }
  const left = input.slice(0, 4096)
  const right = left.map((x, i) => (i % 5 ? -x * 0.2 : 0))
  it('keeps independent LSTM histories and interleaves stereo PCM', () => {
    const dual = renderWav({ models: presets, settings: stereo, pcm: left, right })
    const view = new DataView(dual)
    expect(view.getUint16(22, true)).toBe(2)
    expect(view.getUint16(32, true)).toBe(4)
    expect(view.getUint32(28, true)).toBe(4 * SAMPLE_RATE)
    expect(view.getUint32(40, true)).toBe(4 * left.length)
    const samples = new Int16Array(dual, 44)
    for (const [c, pcm] of [left, right].entries()) {
      const one = new Int16Array(renderWav({ models: presets, settings: defaults, pcm }), 44)
      expect(one.every((v, i) => v === samples[2 * i + c])).toBe(true)
    }
  })
  it('centers a mono source and averages dry stereo, including partial final blocks', () => {
    const pcm = new Float32Array(SAMPLE_RATE + 1).fill(0.6)
    const right = new Float32Array(pcm.length).fill(-0.2)
    const mono = renderWav({
      models: presets,
      settings: { ...defaults, enabled: false },
      pcm,
      right,
    })
    expect(new DataView(mono).getUint16(22, true)).toBe(1)
    expect(new Int16Array(mono, 44).every((s) => s === Math.round(32767 * 0.2))).toBe(true)
    const dual = renderWav({ models: presets, settings: stereo, pcm: left })
    const data = new Int16Array(dual, 44)
    expect(data.every((s, i) => s === data[i ^ 1])).toBe(true)
  })
})
