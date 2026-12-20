import { it, expect } from 'vitest'
import { Ramp, CONTROL_RAMP } from '../src/audio/dsp/Ramp'
import { Amp } from '../src/audio/dsp/Amp'
import { ToneStack, ToneCurve } from '../src/audio/dsp/ToneStack'
import { presets } from '../src/audio/models'
import { SAMPLE_RATE } from '../src/audio/types'
import { latencyReport } from '../src/features/input/latency'

const knobs = { master: 50, gain: 50, bass: 50, middle: 50, treble: 50 }
it('starts immediately and reaches the last requested setting within 3ms', () => {
  expect(CONTROL_RAMP / SAMPLE_RATE).toBeLessThan(0.003)
  const ramp = new Ramp(0)
  ramp.set(100)
  const first = ramp.tick()
  expect(first).toBeGreaterThan(0)
  expect(first).toBeLessThan(1)
  ramp.set(75)
  ramp.set(2)
  for (let i = 1; i < CONTROL_RAMP; i++) {
    expect(ramp.tick()).toBeLessThan(2)
    ramp.set(2)
  }
  expect(ramp.tick()).toBe(2)
})
it('mutes MASTER fully in a single 128-frame quantum', () => {
  const settings = { mode: 'mono' as const, model: 0, knobs, enabled: true }
  const amp = new Amp(presets, settings)
  const sample = Float32Array.from({ length: 256 }, (_, i) => Math.sin(i * 0.137) * 0.1)
  const out = sample.slice()
  amp.process(sample, out)
  amp.set({ ...settings, knobs: { ...knobs, master: 0 } })
  amp.process(sample, out)
  expect(out.slice(0, 90).some((x) => Math.abs(x) > 0.001)).toBe(true)
  expect(out.slice(127).every((x) => x === 0)).toBe(true)
})
it('keeps up with tone changes every render block', () => {
  const stack = new ToneStack('mesa', knobs)
  for (const bass of [1, 99, 20, 50, 100]) {
    const k = { ...knobs, bass }
    const expected = new ToneCurve('mesa', k)
    stack.set('mesa', k)
    for (let i = 0; i < 128; i++) {
      const v = Math.sin(i * 0.042)
      const out = stack.tick(v),
        target = expected.tick(v)
      if (i === 127) expect(out).toBeCloseTo(target, 8)
    }
  }
})
it('does not count unknown hardware latency as zero', () => {
  const metrics = latencyReport(
    { baseLatency: 128 / 44100, outputLatency: 0 } as AudioContext,
    { getSettings: () => ({}) } as MediaStreamTrack,
  )
  expect(metrics).toEqual({ buffer: '2.9 ms', output: '미제공', capture: '미제공' })
})
