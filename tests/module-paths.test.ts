import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, it } from 'vitest'

// Vite resolves extensionless imports by trying .ts before .tsx. On Windows
// the basename is case-insensitive, so e.g. Chart.tsx and chart.ts collide.
it('has unambiguous module paths on case-insensitive filesystems', () => {
  const modules = new Map<string, string>()
  function scan(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) {
        scan(path)
        continue
      }
      if (!/\.[cm]?[jt]sx?$/i.test(entry.name)) continue
      const key = relative('src', path).replace(/\.[^.]+$/, '').toLowerCase()
      const existing = modules.get(key)
      expect(existing, path + ' conflicts with ' + existing).toBeUndefined()
      modules.set(key, path)
    }
  }
  scan('src')
})
