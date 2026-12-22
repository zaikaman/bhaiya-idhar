import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const url = process.env.GAME_URL || 'http://127.0.0.1:3000'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function campaign(touch) {
  const width = touch ? 390 : 1366,
    height = touch ? 844 : 768
  const p = await browser.newPage({
    hasTouch: touch,
    isMobile: touch,
    viewport: { width, height },
  })
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/api/status', (r) => r.fulfill({ json: { vision: false } }))
  await p.route('**/api/identify', (r) => {
    errors.push('Unexpected practice request')
    return r.abort()
  })
  const click = (id) => (touch ? p.tap('#' + id) : p.click('#' + id))
  const press = (k) => p.keyboard.press(k)
  const wait = (n) => p.waitForTimeout(n)
  async function freeze() {
    if (touch) await click('look')
    else await press('f')
    await p.waitForSelector('#clue')
  }
  async function send(text, i = 0) {
    if (touch) await click('suggest' + i)
    else await p.fill('#clue', text)
    if (touch) await click('send')
    else await press('Enter')
    await p.waitForSelector('.verdict')
    console.log(await p.innerText('.verdict'))
  }
  async function next() {
    await p.waitForSelector('#next')
    if (touch) await click('next')
    else await press('Enter')
    await p.waitForSelector('#look')
  }
  async function hold(key, ms) {
    await p.keyboard.down(key)
    await wait(ms)
    await p.keyboard.up(key)
  }
  async function pose(key, id) {
    if (touch) await click(id)
    else await p.keyboard.down(key)
    await wait(160)
    await freeze()
    if (!touch) await p.keyboard.up(key)
  }
  try {
    await p.goto(url)
    await p.waitForSelector('#answer')
    assert.equal(await p.locator('main button').count(), 4)
    if (touch) await click('gameMenu')
    else await press('Escape')
    await p.waitForSelector('#story:focus')
    assert.ok(await p.isDisabled('#midnight'))
    if (touch) await click('closeMenu')
    else {
      await press('ArrowDown')
      await p.waitForSelector('#ravi:focus')
      await press('ArrowUp')
      await p.waitForSelector('#story:focus')
      await press('Escape')
    }
    await p.waitForSelector('#gameMenu:focus')
    if (touch) {
      await click('help')
      await click('toggle')
      await click('resume')
      await click('answer')
      await click('skip')
    } else {
      await p.reload()
      await p.waitForSelector('#answer')
      await press('Enter')
      await p.waitForSelector('#skip')
      await press('Enter')
    }
    await p.waitForSelector('#look')
    await wait(500)
    if (!touch) {
      await freeze()
      await send('Black T-shirt')
      await p.waitForSelector('#look')
      assert.equal(await p.innerText('#pips'), '●●○')
      await press('Escape')
      await p.waitForSelector('dialog[open]')
      await press('Escape')
    }
    await pose('e', 'up')
    await send('Both hands up')
    await next()
    if (touch) {
      await click('wave')
      await wait(1750)
      await click('wave')
    } else await hold('Space', 1750)
    await wait(400)
    await freeze()
    const pic = await p.getAttribute('#shot', 'src')
    if (!touch) await wait(15000)
    assert.equal(await p.getAttribute('#shot', 'src'), pic)
    await send('Only one not waving')
    await next()
    await pose('q', 'dance')
    await send('Dancing')
    await next()
    if (touch) {
      await p.touchscreen.tap(287, 530)
      await wait(3400)
    } else {
      await wait(250)
      const left = await p
        .locator('#you')
        .evaluate((el) => parseFloat(el.style.left) < innerWidth / 2)
      await hold('d', left ? 1520 : 830)
      await hold('s', 600)
      await wait(2600)
    }
    await pose('e', 'up')
    await send('Hands up near the postbox', 2)
    await p.waitForSelector('.receipt')
    assert.ok(
      (await p.innerText('.bill')).includes(touch ? '12 / 12' : '11 / 12'),
    )
    assert.equal(await p.locator('#midnight').count(), 1)
    await click('again')
    await p.waitForSelector('#look')
    console.log(touch ? 'Touch passed' : 'Keyboard passed')
  } catch (e) {
    console.log(await p.innerText('main'))
    await p.screenshot({ path: 'tmp/fail' + width + '.jpg' })
    throw e
  } finally {
    await p.close()
  }
}
try {
  for (const touch of [true, false]) await campaign(touch)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
