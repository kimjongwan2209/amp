import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

test.beforeEach(async ({ page }) => {
  page.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url())
  })
  page.on('pageerror', (e) => {
    throw e
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text())
  })
  await page.goto('/')
  await expect(page.locator('#play')).toBeEnabled()
})
test('playback, seek, device routing and a local file', async ({ page }, info) => {
  const title = page.locator('#current span')
  await expect(title).toHaveText('Mesa Crunch')
  expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.locator('#play').click()
  await expect(page.locator('#status')).toHaveText('재생 중')
  await expect
    .poll(() =>
      page.locator('.meter canvas').evaluate((node) => {
        const data = (node as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 100, 12).data
        return data.some((v, i) => i % 4 === 3 && v === 255)
      }),
    )
    .toBe(true)
  await expect(page.locator('#time')).not.toHaveText('0:00')
  await page.screenshot({ path: info.outputPath('playing.png') })
  await page.locator('#loop').click()
  await page.locator('#play').click()
  await page.locator('#position').press('End')
  await expect(page.locator('#time')).toHaveText('0:16')
  await page.locator('#start').click()
  await expect(page.locator('#time')).toHaveText('0:00')
  await page.locator('#connect').click()
  await page.locator('#listen').click()
  await expect(page.locator('#device')).toBeVisible()
  await page.locator('#listen').click()
  await expect(page.locator('#live')).toBeVisible()
  await page.locator('#stop').click()
  await page.locator('input[type=file]').setInputFiles('src/assets/riff.wav')
  await expect(page.locator('#track')).toHaveText('riff.wav')
  await page.locator('#help').click()
  await expect(page.locator('#info')).toBeVisible()
  await page.keyboard.press('Escape')
  for (const width of [320, 390, 640, 820, 1280]) {
    await page.setViewportSize({ width, height: 740 })
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
  }
})
test('all knobs support wheel, precise entry and cancel', async ({ page }) => {
  for (const knob of await page.locator('.dial input').all()) {
    await knob.hover()
    await page.mouse.down()
    await page.mouse.wheel(0, -120)
    await expect(knob).toHaveValue('51')
    await page.mouse.wheel(0, 120)
    await expect(knob).toHaveValue('50')
    await page.mouse.up()
    await page.mouse.wheel(0, -120)
    await knob.click({ button: 'right' })
    const field = page.locator('#knobValue')
    await expect(field).toHaveValue('50')
    for (const value of ['-1', '101', '4.2', 'abc', '1e2', '']) {
      await field.fill(value)
      await field.press('Enter')
      await expect(knob).toHaveValue('50')
    }
    await field.fill('77')
    await field.press('Escape')
    await expect(knob).toHaveValue('50')
    await knob.click({ button: 'right' })
    await field.fill('100')
    await page.locator('#knobEditor .primary').click()
    await expect(knob).toHaveValue('100')
    await knob.click({ button: 'right' })
    await field.fill('0')
    await field.press('Enter')
    await expect(knob).toHaveValue('0')
    await knob.dblclick()
    await expect(knob).toHaveValue('50')
  }
  const gain = page.getByRole('slider', { name: 'GAIN' })
  const rect = (await gain.boundingBox())!
  await gain.hover()
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2 - 32, { steps: 6 })
  await page.mouse.up()
  await expect(gain).toHaveValue('70')
  await page.locator('#reset').click()
  await expect(gain).toHaveValue('50')
})
async function wav(page: Page) {
  const download = page.waitForEvent('download')
  await page.locator('#save').click()
  return readFile(await (await download).path())
}
// Legacy MVP reference renders of the bundled 16 s riff, all knobs at 50.
test('the WAV renderer reproduces the four reference files', async ({ page }) => {
  for (const [selector, reference] of [
    ['#dry', '73cdddbf23e221f35e2cc0bc18e2c3ed4b97e40463e0b5bb6275e633cc110dee'],
    ['#wet', 'f7fe6d93b813cf6f006cd020037dab0d23c38618fa256344df53c1505485bf09'],
    ['#prev', 'c690109ebea0cec2513fdd7b470b2ef1c5aa4ae0e86e383d7145550d6e2f0749'],
    [
      '#menu button:nth-child(3)',
      'e5270afe114e9d4583dfa84964a9e2906961a3f18f63c044c5605bb1dd7d8a3e',
    ],
  ]) {
    if (selector.startsWith('#menu')) await page.locator('#current').click()
    await page.locator(selector).click()
    const bytes = await wav(page)
    const end = 44 + bytes.readUInt32LE(40)
    expect(bytes.readUInt32LE(4)).toBe(bytes.length - 8)
    expect(bytes.toString('ascii', end)).toContain('Karoryfer')
    expect(bytes.toString('ascii', end)).toContain('https://creativecommons.org/licenses/by/3.0/')
    // Compare the original canonical PCM16 WAV without the new attribution chunk.
    const canonical = Buffer.from(bytes.subarray(0, end))
    canonical.writeUInt32LE(end - 8, 4)
    expect.soft(createHash('sha256').update(canonical).digest('hex')).toBe(reference)
  }
})

test('stereo playback, channel switch and exported L/R audio', async ({ page }) => {
  const frames = 44100
  const bytes = Buffer.alloc(44 + 4 * frames)
  bytes.write('RIFF')
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(2, 22)
  bytes.writeUInt32LE(frames, 24)
  bytes.writeUInt32LE(frames * 4, 28)
  bytes.writeUInt16LE(4, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(frames * 4, 40)
  for (let i = 0; i < frames; i++)
    bytes.writeInt16LE(Math.round(8000 * Math.sin(i * 0.05)), 46 + i * 4)
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'right.wav', mimeType: 'audio/wav', buffer: bytes })
  await expect(page.locator('#track')).toHaveText('right.wav')
  await page.locator('#dry').click()
  await page.getByRole('button', { name: 'STEREO' }).click()
  await page.locator('#play').click()
  const active = () =>
    page.locator('.meter canvas').evaluate((el) => {
      const c = (el as HTMLCanvasElement).getContext('2d')!
      return [1, 11].map((y) => c.getImageData(0, y, 1, 1).data[3] === 255)
    })
  await expect.poll(active).toEqual([false, true])
  const stereo = await wav(page)
  expect(stereo.readUInt16LE(22)).toBe(2)
  expect(stereo.length).toBe(44 + stereo.readUInt32LE(40))
  expect(stereo.readInt16LE(44 + 4 * 20)).toBe(0)
  expect(stereo.readInt16LE(46 + 4 * 20)).toBeGreaterThan(6000)
  await page.getByRole('button', { name: 'MONO' }).click()
  await expect(page.locator('#status')).toHaveText('재생 중')
  const mono = await wav(page)
  expect(mono.readUInt16LE(22)).toBe(1)
  expect(
    Math.abs(2 * mono.readInt16LE(44 + 2 * 20) - stereo.readInt16LE(46 + 4 * 20)),
  ).toBeLessThanOrEqual(1)
})

test('live input 1 + 2 keeps a right-only source separate', async ({ page }) => {
  await page.locator('#dry').click()
  await page.locator('#connect').click()
  await page.locator('#listen').click()
  await page.locator('#channel').selectOption('-1')
  await page.evaluate(async () => {
    const ctx = new AudioContext({ sampleRate: 44100 })
    await ctx.resume()
    const out = ctx.createMediaStreamDestination()
    const right = ctx.createOscillator()
    const volume = ctx.createGain()
    volume.gain.value = 0.1
    const merger = ctx.createChannelMerger(2)
    right.connect(volume).connect(merger, 0, 1)
    merger.connect(out)
    right.start()
    navigator.mediaDevices.getUserMedia = async () => out.stream
  })
  await page.locator('#listen').click()
  await expect(page.locator('#live')).toBeVisible()
  await expect(page.getByRole('button', { name: 'STEREO' })).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(() =>
      page.locator('.meter canvas').evaluate((el) => {
        const c = (el as HTMLCanvasElement).getContext('2d')!
        return [1, 11].map((y) => c.getImageData(0, y, 1, 1).data[3] === 255)
      }),
    )
    .toEqual([false, true])
  await page.locator('#stop').click()
})
