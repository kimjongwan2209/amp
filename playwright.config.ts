import { defineConfig } from '@playwright/test'
const built = process.env.TEST_PREVIEW === '1'
const port = built ? 4318 : 4317
const baseURL = 'http://127.0.0.1:' + port
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL,
    viewport: { width: 1360, height: 900 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
  webServer: {
    command:
      'npm run ' +
      (built ? 'preview' : 'dev') +
      ' -- --host 127.0.0.1 --port ' +
      port +
      ' --strictPort',
    url: baseURL,
  },
})
