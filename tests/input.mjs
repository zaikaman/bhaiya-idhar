import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 800 },
  })
  const session = await page.context().newCDPSession(page)
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:3000')
  await page.tap('#answer')
  await page.tap('#skip')
  const center = async (id, n) => {
    const box = await page.locator(id).boundingBox()
    return { id: n, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const hand = await center('#wave', 1),
    shutter = await center('#look', 2)
  const touch = (type, touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', [hand])
  await page.waitForTimeout(1800)
  await touch('touchStart', [hand, shutter])
  await touch('touchEnd', [])
  await page.waitForSelector('#shot', { timeout: 3000 })
  assert.match(await page.innerText('#suggest0'), /waving/i)
  const original = await page.getAttribute('#shot', 'src')
  await page.setViewportSize({ width: 800, height: 360 })
  assert.equal(await page.getAttribute('#shot', 'src'), original)
  await page.tap('#retake')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForSelector('dialog[open]')
  const left = await page.innerText('#seconds')
  await page.waitForTimeout(1200)
  assert.equal(await page.innerText('#seconds'), left)
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.tap('#resume')
  await page.tap('#pause')
  await page.tap('label:has(#toggle)')
  assert.equal(await page.isChecked('#toggle'), true)
  assert.match(await page.innerText('#tipMode'), /again to stop/)
  assert.equal(await page.isDisabled('#relax'), true)
  for (const [width, height] of [
    [1536, 730],
    [844, 390],
    [568, 320],
    [390, 844],
    [320, 720],
  ]) {
    await page.setViewportSize({ width, height })
    const { edges, fits } = await page
      .locator('dialog[open]')
      .evaluate((menu) => {
        const inputs = [...menu.querySelectorAll('.option input')]
        return {
          edges: inputs.map((input) =>
            Math.round(input.getBoundingClientRect().right),
          ),
          fits:
            menu.scrollWidth <= menu.clientWidth &&
            menu.scrollHeight <= menu.clientHeight,
        }
      })
    assert.ok(
      edges.length >= 3 && new Set(edges).size === 1,
      `Switch alignment at ${width}px`,
    )
    assert.ok(fits, `Pause overflow at ${width} × ${height}`)
  }
  await page.tap('#home')
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.reload()
  await page.tap('#answer')
  await page.tap('#skip')
  for (const size of [
    [1920, 1080],
    [1366, 768],
    [844, 390],
    [320, 720],
    [360, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: size[0], height: size[1] })
    await page.waitForTimeout(250)
    const clipped = await page.locator('main button').evaluateAll((nodes) =>
      nodes
        .filter((n) => {
          const r = n.getBoundingClientRect()
          return (
            r.left < 0 ||
            r.top < 0 ||
            r.bottom > innerHeight ||
            r.right > innerWidth ||
            r.height < 44 ||
            r.width < 44
          )
        })
        .map((n) => n.id),
    )
    assert.deepEqual(clipped, [])
    const stick = await page.locator('#stick').boundingBox()
    if (stick) {
      const find = await page.locator('#find').boundingBox()
      assert.ok(
        stick.x + stick.width <= find.x,
        `Thumbstick overlap at ${size[0]}px`,
      )
    }
  }
  console.log(
    'Multi-touch, rotated snapshot, tab pause, switch alignment and viewport checks passed',
  )
} finally {
  await browser.close()
}
