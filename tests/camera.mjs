import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ],
})
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  // Supply landmark frames at the MediaPipe boundary. Nothing in the game
  // needs to know it's a test, and Chrome never opens a physical camera.
  await page.route(
    /vision_bundle-.*\.js|@mediapipe_tasks-vision\.js/,
    (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: `
        export const FilesetResolver = { forVisionTasks() {} }
        export const PoseLandmarker = {
          createFromOptions() {
            return {
              detectForVideo() { return { landmarks: [window.points] } },
              close() {}
            }
          }
        }
      `,
      }),
  )
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:3000')
  for (const id of ['answer', 'skip', 'cam', 'allow']) await page.click('#' + id)
  await page.waitForSelector('#preview')
  async function hold(side, center = 0.5) {
    await page.evaluate(
      ({ side, center }) => {
        window.points = []
        for (const [i, hand] of ['left', 'right'].entries()) {
          const x = center + (i - 0.5) * 0.3
          window.points[11 + i] = { x, y: 0.5, visibility: 1 }
          window.points[15 + i] = {
            x,
            y: side === hand ? 0.2 : 0.8,
            visibility: 1,
          }
        }
      },
      { side, center },
    )
    await page.waitForTimeout(380)
  }
  const dancing = '#dance[aria-pressed="true"]'
  await hold('left')
  await page.waitForSelector('#wave[aria-pressed="true"]')
  await hold('right')
  await hold('left')
  await page.waitForSelector(dancing)
  await page.click('#look')
  assert.match(await page.innerText('#suggest0'), /dancing/i)
  await hold('idle')
  await page.click('#retake')
  await page.waitForSelector(dancing, { state: 'detached' })
  for (const x of [0.5, 0.4, 0.6, 0.4]) await hold('idle', x)
  await page.waitForSelector(dancing)
  await page.keyboard.down('e')
  await page.waitForSelector('#up[aria-pressed="true"]')
  await page.keyboard.up('e')
  await page.waitForSelector(dancing)
  await page.click('#cam')
  await page.waitForSelector(dancing, { state: 'detached' })
  assert.equal(
    await page.locator('video').evaluate((v) => v.srcObject === null),
    true,
  )
  console.log('Camera dance, frozen clue, keyboard override and release passed')
} finally {
  await browser.close()
}
