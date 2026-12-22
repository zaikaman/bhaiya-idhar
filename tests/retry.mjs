import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  reducedMotion: 'reduce',
})
const base = process.env.GAME_URL || 'http://127.0.0.1:3000'
await p.route('**/api/status', (r) => r.fulfill({ json: { vision: false } }))
p.setDefaultTimeout(7000)
async function send(text) {
  await p.keyboard.press('f')
  await p.fill('#clue', text)
  await p.keyboard.press('Enter')
  await p.waitForSelector('.verdict')
}
try {
  await p.goto(base)
  await p.click('#help')
  await p.click('#relax')
  await p.click('#resume')
  await p.click('#answer')
  await p.click('#skip')
  for (let n = 0; n < 4; n++) {
    await p.waitForSelector('#look')
    assert.equal(await p.innerText('#seconds'), '∞')
    for (let i = 0; i < 3; i++) {
      await send(i === 1 ? 'blue shirt' : 'Black T-shirt')
      if (i < 2) await p.waitForSelector('#look')
    }
    await p.click('#retry')
    assert.equal(await p.innerText('#pips'), '●●●')
    if (n < 3) {
      await p.keyboard.down('q')
      await p.waitForTimeout(125)
      await send('Dancing')
      await p.keyboard.up('q')
      await p.waitForSelector('#next')
      assert.match(
        await p.innerText('.bill'),
        new RegExp(3 * (n + 1) + ' / 12'),
      )
      await p.click('#next')
    }
    console.log('Retry passed on Night ' + (n + 1))
  }
} finally {
  await browser.close()
}
