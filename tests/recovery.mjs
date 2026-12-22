import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const url = process.env.GAME_URL || 'http://127.0.0.1:3000'
const p = await browser.newPage({ permissions: [] })
await p.addInitScript(() => {
  navigator.mediaDevices.getUserMedia = async () => {
    throw new DOMException('Denied', 'NotAllowedError')
  }
})
const count = async () => p.locator('#pips').innerText()
p.setDefaultTimeout(6500)
let attempts = 0
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
await p.route('**/api/status', (route) =>
  route.fulfill({ json: { vision: true } }),
)
const photos = []
await p.route('**/api/identify', async (route) => {
  const data = route.request().postDataJSON()
  assert.deepEqual(Object.keys(data).sort(), [
    'allowedLabels',
    'clue',
    'requestId',
    'sceneDataUrl',
  ])
  photos.push(data.sceneDataUrl)
  const reply = {
    requestId: data.requestId,
    mode: 'vision',
    matches: data.allowedLabels,
  }
  const n = ++attempts
  if (n === 1) return route.fulfill({ status: 429 })
  if (n === 2) return route.fulfill({ json: { ...reply, matches: ['A', 'A'] } })
  if (n === 3)
    return route.fulfill({ json: { ...reply, requestId: 'another' } })
  if (n === 6) return route.abort()
  await new Promise((r) => setTimeout(r, 1150))
  await route.fulfill({ json: reply }).catch(() => {})
})
try {
  await p.goto(url)
  for (const id of ['answer', 'skip', 'cam', 'allow']) await p.click('#' + id)
  await p.waitForSelector('#hint:has-text("Camera unavailable")')
  await p.click('#look')
  await p.fill('#clue', 'Pick A')
  await p.keyboard.press('Enter')
  assert.equal(attempts, 0)
  await p.fill('#clue', 'Black T-shirt')
  await p.keyboard.press('Enter')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#retryAI')
  assert.equal(attempts, 1)
  for (let i = 0; i < 3; i++) await p.click('#retryAI')
  await p.focus('#fly')
  await p.keyboard.press('Space')
  assert.equal(await p.innerText('#swats'), '× 1')
  assert.equal(await p.getAttribute('#shot', 'src'), photos[0])
  await p.click('#pause')
  await p.waitForTimeout(1550)
  assert.equal(await p.locator('.verdict').count(), 0)
  assert.equal(new Set(photos).size, 1)
  await p.click('#resume')
  await p.waitForSelector('.verdict')
  await p.waitForSelector('#look')
  assert.equal(await count(), '●●○')
  await p.click('#look')
  await p.fill('#clue', 'Black shirt')
  await p.click('#send')
  await p.click('#pause')
  await p.click('dialog #home')
  await p.waitForTimeout(1500)
  await p.waitForSelector('#answer')
  await p.click('#answer')
  await p.click('#skip')
  await p.keyboard.down('e')
  await p.waitForTimeout(300)
  await p.keyboard.press('f')
  await p.keyboard.up('e')
  await p.fill('#clue', 'Both hands up')
  await p.click('#send')
  await p.click('#local')
  await p.waitForSelector('#next')
  assert.match(await p.innerText('.ticket'), /Local practice/)
  assert.deepEqual(errors, [])
  console.log(
    'Camera denial, validation, duplicates, throttling, pause, abandoned replies and local recovery passed',
  )
} catch (e) {
  console.log((await p.locator('body').innerText()).slice(0, 700))
  throw e
} finally {
  await browser.close()
}
