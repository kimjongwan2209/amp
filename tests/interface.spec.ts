import { expect, test, type Page } from '@playwright/test'

async function openSetup(page: Page) {
  await page.goto('/')
  await page.locator('#connect').click()
}

test('shows a signal on input 2 and allows routing it without reopening the interface', async ({
  page,
}) => {
  await openSetup(page)
  await page.locator('#listen').click()
  await expect(page.locator('#device')).toBeVisible()
  await page.evaluate(async () => {
    const context = new AudioContext({ sampleRate: 48000 })
    await context.resume()
    const out = context.createMediaStreamDestination()
    const signal = context.createOscillator()
    const gain = context.createGain()
    gain.gain.value = 0.08
    const pair = context.createChannelMerger(2)
    signal.connect(gain).connect(pair, 0, 1)
    pair.connect(out)
    signal.start()
    let calls = 0
    navigator.mediaDevices.getUserMedia = async () => {
      if (++calls > 1) throw Error('Device was reopened')
      return out.stream
    }
  })
  await page.locator('#listen').click()
  await expect(page.locator('#live')).toBeVisible()
  await page.locator('[aria-controls=rack-input]').click()
  await expect(page.locator('#input-hint')).toContainText('CH 2에 신호')
  await expect(page.locator('.rack-values b').first()).toHaveText('−∞')
  await page.getByRole('button', { name: 'CH 2', exact: true }).click()
  await expect(page.locator('.rack-values b').first()).not.toHaveText('−∞')
  await expect(page.locator('#input-hint')).toContainText('신호 감지')
  await page.locator('#stop').click()
  await expect(page.locator('#live')).not.toBeVisible()
})

test('permission denied is distinguished from hardware in use', async ({ page }) => {
  await openSetup(page)
  await page.evaluate(() => {
    navigator.mediaDevices.enumerateDevices = async () => []
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('denied', 'NotAllowedError')
    }
  })
  await page.locator('#listen').click()
  await expect(page.locator('#error')).toContainText('사이트 설정')
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('busy', 'NotReadableError')
    }
  })
  await page.locator('#listen').click()
  await expect(page.locator('#error')).toContainText('다른 앱')
})

test('a busy default microphone does not block a previously authorized USB device', async ({
  page,
}) => {
  await openSetup(page)
  await page.evaluate(() => {
    navigator.mediaDevices.enumerateDevices = async () => [
      { kind: 'audioinput', deviceId: 'usb', label: 'USB Audio' } as MediaDeviceInfo,
    ]
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (options) => {
      const audio = options?.audio as MediaTrackConstraints
      if ((audio?.deviceId as ConstrainDOMStringParameters)?.exact !== 'usb')
        throw new DOMException('busy', 'NotReadableError')
      return original({ audio: true })
    }
  })
  await page.locator('#listen').click()
  await expect(page.locator('#device')).toHaveValue('usb')
  await page.locator('#listen').click()
  await expect(page.locator('#live')).toBeVisible()
  await page.locator('#stop').click()
})
