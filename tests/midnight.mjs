import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = process.env.GAME_URL || 'http://127.0.0.1:3000'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const photos = []
async function open(seed, phone = false) {
  const p = await browser.newPage({
    reducedMotion: 'reduce',
    hasTouch: phone,
    isMobile: phone,
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
  })
  p.setDefaultTimeout(7500)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/api/status', (r) => r.fulfill({ json: { vision: phone } }))
  await p.addInitScript(
    ({ seed, phone }) => {
      localStorage.setItem('bhaiya:bestAI visionfalse', '11')
      localStorage.setItem('bhaiya:relax', String(phone))
      const random = crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues = (a) =>
        a.length === 1 ? a.fill(seed) : random(a)
      window.SpeechRecognition = class {
        start() {
          window.mic = this
        }
        abort() {}
        stop() {}
      }
    },
    { seed, phone },
  )
  await p.goto(url)
  if (phone) await p.tap('#gameMenu')
  else await p.click('#gameMenu')
  if (phone) await p.tap('#midnight')
  else await p.click('#midnight')
  return p
}
try {
  const p = await open(13)
  await p.route('**/api/identify', (r) => {
    errors.push('Unexpected live request')
    return r.abort()
  })
  await p.click('#startRun')
  const walk = async (right) => {
    await p.mouse.click(right ? 998 : 368, 585)
    await p.waitForTimeout(2200)
    await p.keyboard.down('e')
    await p.waitForTimeout(100)
    await p.keyboard.press('f')
    await p.keyboard.up('e')
    await p.waitForSelector('#clue')
  }
  const send = async (text) => {
    await p.fill('#clue', text)
    await p.keyboard.press('Enter')
    await p.waitForSelector('.verdict')
  }
  for (let i = 1; i <= 2; i++) {
    await walk(false)
    await send('Hands up by scooter')
    await p.waitForSelector('#continueRun')
    assert.match(await p.innerText('.bill'), new RegExp('Deliveries\\s*' + i))
    if (i === 2) assert.match(await p.innerText('.forecast'), /roz scooter/)
    await p.keyboard.press('Enter')
    await p.waitForSelector('#look')
  }
  assert.match(await p.innerText('.nightHUD'), /Bad Network/)
  await walk(false)
  await p.click('#talk')
  await p.evaluate(() =>
    window.mic.onresult({
      results: [
        { 0: { transcript: 'Both hands up by the scooter' }, isFinal: true },
      ],
    }),
  )
  await p.click('#send')
  assert.match(await p.innerText('#notice'), /Four words/)
  await p.click('#suggest2')
  assert.match(await p.innerText('#wordCount'), /4\/4/)
  await p.click('#send')
  assert.match(await p.innerText('.verdict'), /2 matches/)
  await p.waitForSelector('#look')
  assert.match(await p.innerText('.nightHUD'), /Streak 0/i)
  await walk(true)
  await send('Hands up by postbox')
  await p.waitForSelector('#continueRun')
  assert.match(await p.innerText('.bill'), /Deliveries\s*3/)
  await p.click('#home')
  assert.equal(
    await p.evaluate(() => localStorage.getItem('bhaiya:midnight:local:timed')),
    '3',
  )
  assert.equal(
    await p.evaluate(() => localStorage.getItem('bhaiya:bestAI visionfalse')),
    '11',
  )
  await p.click('#gameMenu')
  await p.click('#midnight')
  await p.click('#startRun')
  for (let left = 2; left >= 0; left--) {
    const mix = await p.innerText('.mix')
    for (let i = 0; i < 3; i++) {
      await p.waitForSelector('#look')
      assert.equal(
        await p.innerText('#pips'),
        '●'.repeat(3 - i) + '○'.repeat(i),
      )
      await p.keyboard.press('f')
      await send('Blue shirt')
    }
    await p.waitForSelector('.midnightTicket')
    assert.match(
      await p.innerText('.bill'),
      new RegExp(left + ' (life|lives) left'),
    )
    if (left) {
      await p.click('#continueRun')
      assert.notEqual(await p.innerText('.mix'), mix)
      assert.match(await p.innerText('.mix'), /#1/)
    }
  }
  assert.match(await p.innerText('.midnightTicket'), /Shift over!/)
  await p.click('#againRun')
  await p.click('#startRun')
  assert.match(await p.innerText('.nightHUD'), /0 delivered/i)
  assert.equal(await p.getAttribute('.lives', 'aria-label'), '3 lives left')
  await p.close()

  const phone = await open(4, true)
  await phone.route('**/api/identify', async (r) => {
    const data = r.request().postDataJSON()
    assert.deepEqual(Object.keys(data).sort(), [
      'allowedLabels',
      'clue',
      'requestId',
      'sceneDataUrl',
    ])
    photos.push(data.sceneDataUrl)
    if (photos.length === 1) {
      await new Promise((resolve) => setTimeout(resolve, 10200))
      return r
        .fulfill({
          json: { requestId: data.requestId, mode: 'vision', matches: [] },
        })
        .catch(() => {})
    }
    return r.fulfill({ status: 429 })
  })
  assert.equal(await phone.locator('#startLocal').count(), 0)
  await phone.tap('#startRun')
  assert.equal(await phone.innerText('#seconds'), '∞')
  await phone.tap('#up')
  await phone.tap('#look')
  await phone.tap('#retake')
  await phone.keyboard.down('e')
  await phone.waitForTimeout(180)
  await phone.tap('#look')
  await phone.keyboard.up('e')
  await phone.tap('#suggest0')
  await phone.tap('#send')
  await phone.tap('#fly')
  await phone.waitForSelector('#switch', { timeout: 13000 })
  await phone.tap('#switch')
  await phone.tap('#send')
  await phone.waitForSelector('#continueRun')
  assert.equal(photos.length, 2)
  assert.equal(photos[0], photos[1])
  assert.match(await phone.innerText('.ticket'), /Local practice/)
  assert.match(await phone.innerText('.bill'), /3 lives left/)
  assert.match(await phone.innerText('.bill'), /1 \/ 5/)
  await phone.tap('#home')
  const saved = await phone.evaluate(() => [
    localStorage.getItem('bhaiya:midnight:local:untimed'),
    localStorage.getItem('bhaiya:midnight:live:untimed'),
  ])
  assert.deepEqual(saved, ['1', null])
  assert.deepEqual(errors, [])
  console.log(
    'Midnight unlock, scooter trap, alternate route, word limit, delayed reply, cancellation, quota and local high scores passed',
  )
} finally {
  await browser.close()
}
