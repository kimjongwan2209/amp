import { it, expect } from 'vitest'
import { Convolver } from '../src/audio/dsp/cabinet/Convolver'
import { ToneCurve } from '../src/audio/dsp/ToneStack'
import { InputMeter } from '../src/audio/dsp/InputMeter'
import { ChannelAmp } from '../src/audio/dsp/ChannelAmp'
import { presets } from '../src/audio/models'
import { Calibration } from '../src/features/rack/calibration'
import { defaultCabinet, prepareImpulse } from '../src/features/rack/impulses'
import { renderWav } from '../src/features/export/wav'

it('matches direct convolution up to the last tap with no block delay', () => {
  const input = Float32Array.from(
    { length: 700 },
    (_, i) => Math.cos(0.31 * i) * Math.sin(i * 0.073),
  )
  const impulse = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i * i * 0.75 + 1) * 0.04)
  const filter = new Convolver(impulse)
  const expected = new Float64Array(impulse.length + input.length)
  input.forEach((x, i) => {
    for (let j = 0; j < impulse.length; j++) expected[i + j] += x * impulse[j]
  })
  let error = 0
  for (let i = 0; i < expected.length; i++)
    error = Math.max(error, Math.abs(expected[i] - filter.tick(input[i] ?? 0)))
  expect(error).toBeLessThan(0.00001)
})

it('rejects silent and invalid IRs and removes leading silence', () => {
  expect(() => prepareImpulse(new Float32Array(50))).toThrow()
  expect(() => prepareImpulse(new Float32Array([1, NaN]))).toThrow()
  expect([...prepareImpulse(new Float32Array([0, 0, 0.5]))]).toEqual([1])
  expect(prepareImpulse(new Float32Array(6000).fill(1))).toHaveLength(4096)
})

it('meters stereo peaks and RMS before trim and sets an absolute trim once', () => {
  const meter = new InputMeter()
  const left = new Float32Array(1024),
    right = left.map(() => 0.5)
  expect(meter.measure(left, right)).toBeUndefined()
  const reading = meter.measure(left, right)!
  expect(reading.peak).toBe(0.5)
  expect(reading.rms).toBeCloseTo(0.5 / Math.SQRT2)
  const capture = new Calibration()
  for (let i = 0; i < 86; i++) expect(capture.add(reading)).toBeGreaterThan(0)
  expect(capture.add(reading)).toBe(0)
  expect(capture.result().trim).toBe(-6)
  for (const peak of [0, 0.0005, 1]) {
    const invalid = new Calibration()
    invalid.add({ frames: 176400, peak, rms: peak })
    expect(invalid.result().trim).toBeUndefined()
  }
})

it.each(['princeton', 'mesa', 'soldano'])(
  'keeps neutral exact and stable at the limits for %s',
  (id) => {
    const neutral = new ToneCurve(id, { bass: 50, middle: 50, treble: 50 })
    expect(neutral.tick(-0.33)).toBe(-0.33)
    const change = (middle: number) =>
      new ToneCurve(id, { bass: 90, middle, treble: 50 }).db(320) -
      new ToneCurve(id, { bass: 15, middle, treble: 50 }).db(320)
    expect(Math.abs(change(10) - change(80))).toBeGreaterThan(0.1)
    for (const bass of [0, 100])
      for (const middle of [0, 100])
        for (const treble of [0, 100]) {
          const curve = new ToneCurve(id, { bass, middle, treble })
          let max = 0
          for (let i = 0; i < 44100; i++) max = Math.max(max, Math.abs(curve.tick(i === 0 ? 1 : 0)))
          expect(max).toBeLessThan(10)
          expect(Math.abs(curve.tick(0))).toBeLessThan(1e-6)
        }
  },
)

it('keeps the cab and trim out of dry audio, matches the WAV worker in stereo', () => {
  const settings = {
    enabled: true,
    mode: 'stereo' as const,
    model: 1,
    knobs: { gain: 65, bass: 37, middle: 77, treble: 28, master: 47 },
    inputDb: -4,
    cabinet: { ...defaultCabinet, enabled: true },
  }
  const pcm = Float32Array.from({ length: 44333 }, (_, i) => Math.sin(i * 0.053) * 0.06)
  const right = pcm.map((x) => x * -0.4)
  const save = (s: typeof settings) =>
    new Int16Array(renderWav({ models: presets, settings: s, pcm, right }), 44)
  const wav = save(settings)
  const amp = new ChannelAmp(presets, settings)
  const l = new Float32Array(pcm.length),
    r = l.slice()
  for (let i = 0; i < pcm.length; i += 128)
    amp.process(
      pcm.subarray(i, i + 128),
      right.subarray(i, i + 128),
      l.subarray(i, i + 128),
      r.subarray(i, i + 128),
    )
  expect(
    l.every(
      (x, i) => Math.round(x * 32767) === wav[i * 2] && Math.round(r[i] * 32767) === wav[2 * i + 1],
    ),
  ).toBe(true)
  const bypass = save({ ...settings, enabled: false })
  expect(pcm.every((x, i) => Math.round(x * 32767) === bypass[i * 2])).toBe(true)
  for (const other of [
    { ...settings, inputDb: 0 },
    { ...settings, cabinet: defaultCabinet },
  ]) {
    const compare = save(other)
    expect(compare.some((v, i) => Math.abs(v - wav[i]) > 100)).toBe(true)
  }
})
