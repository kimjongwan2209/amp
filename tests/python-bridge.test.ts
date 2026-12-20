import { it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { parsePreset } from '../src/audio/models/contract'
import { presets } from '../src/audio/models'

// Python is optional. Enable this test explicitly when developing the exporter.
it.skipIf(!process.env.RIFFROOM_PYTHON)(
  'accepts a preset emitted by Python without changing weights',
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'riffroom-'))
    try {
      const args = [
        'training/export_model.py',
        'models/FenderPrinceton_clean.json',
        '--name',
        'Check',
        '--level',
        '1.65',
        '--id',
        'test-clean',
        '--output-dir',
        dir,
        '--sample-rate',
      ]
      const run = (rate: string) =>
        execFileSync(process.env.RIFFROOM_PYTHON!, [...args, rate], { stdio: 'pipe' })
      expect(() => run('48000')).toThrow()
      run('44100')
      const result = parsePreset(JSON.parse(readFileSync(join(dir, 'test-clean.json'), 'utf8')))
      expect(result.network.state_dict).toEqual(presets[0].network.state_dict)
      expect(result.level).toBe(1.65)
      expect(() => run('44100')).toThrow()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  },
)
