import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { deck, challenge } from '../src/daily.ts'
import { build } from '../src/madness.ts'
import { snapshot } from '../src/scene.ts'
import { seeded } from '../src/rules.ts'
const url = process.env.GAME_URL || 'http://127.0.0.1:3000'
const b = await chromium.launch({ channel: 'chrome' })
const day = '2027-03-10',
  orders = deck(day),
  errors = []
const storage = 'bhaiya:daily:' + challenge(day)
async function open(mobile) {
  const p = await b.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
    reducedMotion: 'reduce',
    isMobile: mobile,
    hasTouch: mobile,
  })
  p.setDefaultTimeout(11000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/api/status', (r) => r.fulfill({ json: { vision: true } }))
  await p.clock.setFixedTime(new Date(day + 'T23:59:00Z'))
  await p.goto(url)
  await p.click('#gameMenu')
  await p.click('#daily')
  assert.equal(await p.locator('#dailyLocal').count(), 0)
  await p.click('#dailyStart')
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), storage), null)
  await p.click('#look')
  return p
}
try {
  const phone = await open(true)
  const shot = await phone.getAttribute('#shot', 'src')
  await phone.close()
  const p = await open(false)
  assert.ok(
    shot === (await p.getAttribute('#shot', 'src')),
    'same board, labels and photo on both devices',
  )
  const click = (id) => p.click('#' + id)
  const state = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), storage)
  const wallet = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('bhaiya:locker')))
  let n = 1
  let outage = false
  await p.route('**/api/identify', async (r) => {
    const data = r.request().postDataJSON()
    if (n === 7 && !outage) {
      outage = true
      return r.fulfill({ status: 429 })
    }
    const o = orders[n - 1],
      w = build(o, true)
    const label = snapshot(w, seeded(o.seed)).answer
    return r.fulfill({
      json: {
        requestId: data.requestId,
        mode: 'vision',
        matches: data.clue === 'Blue shirt' ? [] : [label],
      },
    })
  })
  await click('retake')
  const points = [3, 2, 1, 0, 3, 1, 3, 3, 3, 3]
  for (const replay of [false, true]) {
    for (n = 1; n <= 10; n++) {
      await p.waitForSelector('#look')
      const right = n === 5
      const key = right ? 'ArrowRight' : 'ArrowLeft'
      await p.keyboard.down(key)
      await p.waitForTimeout(2030)
      await p.keyboard.up(key)
      const misses = replay ? 0 : 3 - points[n - 1]
      for (let j = 0; j <= Math.min(2, misses); j++) {
        await click('look')
        await p.fill(
          '#clue',
          j < misses ? 'Blue shirt' : right ? 'Far right' : 'Far left',
        )
        await click('send')
        if (!replay && n >= 7)
          await p.waitForSelector(
            n === 7
              ? '.verdict:has-text("Local")'
              : '.verdict:has-text("Live")',
          )
        if (j < misses && j < 2) {
          await p.waitForSelector('#look')
          if (!replay && n === 3 && j === 0) {
            await p.clock.setFixedTime(new Date('2027-03-11T00:02:00Z'))
            await p.reload()
            await click('gameMenu')
            assert.match(await p.innerText('#daily'), /Resume pickup #3/)
            await click('daily')
            assert.match(await p.innerText('.briefing'), /2027-03-10/)
            await click('dailyStart')
            assert.equal(await p.innerText('#pips'), '●●○')
          }
        }
      }
      await p.waitForSelector('.dailySlip')
      if (!replay && n === 7) assert.equal((await state()).local, true)
      assert.equal(
        await p
          .locator('.strip span')
          .nth(n - 1)
          .innerText(),
        String(replay ? 3 : points[n - 1]),
      )
      if (n < 10) await click('dailyNext')
    }
    assert.deepEqual((await state()).scores, points)
    assert.equal((await wallet()).balance, 22)
    if (!replay) {
      assert.match(await p.innerText('#sharePreview'), /Local · Timed\s+22\/30/)
      assert.doesNotMatch(await p.innerText('#sharePreview'), /Far left/)
      await p.check('#include')
      assert.match(await p.innerText('#sharePreview'), /Far left/)
      await click('dailyPractice')
    } else assert.match(await p.innerText('.dailySlip'), /Live · Timed/)
  }
  await click('official')
  assert.match(await p.innerText('#sharePreview'), /22\/30/)
  await click('daily')
  assert.match(await p.innerText('.briefing'), /2027-03-11/)
  await click('home')
  await click('gameMenu')
  await click('locker')
  await click('shop')
  await click('item-chai')
  await click('item-sunrise')
  await p.reload()
  await p.waitForSelector('.variant')
  assert.equal((await wallet()).balance, 5)
  assert.equal((await wallet()).receipt, 'chai')
  assert.deepEqual(errors, [])
  console.log(
    'Shared photo, overnight resume, pickup seven outage, 22/30 official vs 30/30 replay, wallet and artwork passed',
  )
} finally {
  await b.close()
}
