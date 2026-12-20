import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  base: './',
  worker: { format: 'es' },
  server: { host: '127.0.0.1', port: 5173, strictPort: false },
  test: { setupFiles: ['tests/setup.ts'], include: ['tests/**/*.test.ts'] },
})
