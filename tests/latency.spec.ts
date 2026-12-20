import { test, expect } from '@playwright/test'

test('sends a knob change to the worklet in the same event, before React paints', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => {
    const send = MessagePort.prototype.postMessage
    MessagePort.prototype.postMessage = function (message, ...args: unknown[]) {
      if (message?.knobs) document.body.dataset.sent = String(message.knobs.gain)
      return Reflect.apply(send, this, [message, ...args])
    }
  })
  await page.locator('#play').click()
  await expect(page.locator('#status')).toHaveText('재생 중')
  const knob = page.getByRole('slider', { name: 'GAIN' })
  await knob.hover()
  await page.mouse.down()
  const value = await knob.evaluate((el) => {
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }))
    return document.body.dataset.sent
  })
  await page.mouse.up()
  expect(value).toBe('51')
  await expect(knob).toHaveValue('51')
})

test('requests minimum latency and allows an explicit wired sink', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    const media = navigator.mediaDevices
    const list = media.enumerateDevices.bind(media)
    const capture = media.getUserMedia.bind(media)
    media.enumerateDevices = async () => [
      ...(await list()),
      { kind: 'audiooutput', label: 'USB wired', deviceId: 'usb-wired' } as MediaDeviceInfo,
    ]
    media.getUserMedia = async (options) => {
      const audio = options?.audio as MediaTrackConstraints & { latency?: { ideal: number } }
      if (audio?.deviceId) document.body.dataset.latency = String(audio.latency?.ideal)
      return capture(options)
    }
    Object.defineProperty(AudioContext.prototype, 'setSinkId', {
      value: async function (id: string) {
        document.body.dataset.outputId = id
      },
    })
  })
  await page.locator('#connect').click()
  await page.locator('#listen').click()
  await page.locator('#output').selectOption('usb-wired')
  await page.locator('#listen').click()
  await expect(page.locator('.latency-info')).toContainText('저지연 모드')
  await expect(page.locator('body')).toHaveAttribute('data-latency', '0')
  await expect(page.locator('body')).toHaveAttribute('data-output-id', 'usb-wired')
  await page.locator('#stop').click()
})
