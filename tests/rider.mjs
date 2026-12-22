import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { replies } from '../src/caller.ts'
const b = await chromium.launch({ channel: 'chrome' })
const url = process.env.GAME_URL || 'http://127.0.0.1:3000'
const errors = []
try {
  for (const phone of [false, true]) {
    const p = await b.newPage({
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: 'reduce',
      viewport: phone
        ? { width: 360, height: 800 }
        : { width: 1366, height: 768 },
    })
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/api/status', (r) =>
      r.fulfill({ json: { vision: !phone } }),
    )
    await p.route('**/api/identify', (r) => {
      errors.push('Wrong endpoint')
      return r.abort()
    })
    const asked = []
    await p.route('**/api/student', async (r) => {
      const packet = r.request().postDataJSON()
      assert.deepEqual(Object.keys(packet).sort(), [
        'fact',
        'personality',
        'question',
        'requestId',
      ])
      asked.push(packet)
      if (asked.length === 3) {
        assert.equal(packet.fact, 'waving')
        return r.fulfill({
          json: {
            mode: 'student',
            requestId: packet.requestId,
            line: 'I am student A. I am dancing.',
          },
        })
      }
      if (asked.length === 4) {
        assert.equal(packet.question, 'hello')
        await new Promise((resolve) => setTimeout(resolve, 9900))
        return r.abort().catch(() => {})
      }
      return r.fulfill({
        json: {
          mode: 'student',
          requestId: packet.requestId,
          line: replies(packet)[1],
        },
      })
    })
    const click = (id) => (phone ? p.tap('#' + id) : p.click('#' + id))
    await p.goto(url)
    await click('gameMenu')
    await click('ravi')
    assert.equal(await p.locator('#riderLocal').count(), 0)
    if (!phone) {
      await p.keyboard.press('Escape')
      await p.waitForSelector('#ravi:focus')
      await p.keyboard.press('Enter')
      await p.waitForSelector('#riderStart:focus')
    }
    await click('riderStart')
    for (let i = 1; i <= 3; i++) {
      if (!phone && i === 2) {
        await p.waitForSelector('.callerPanel:has-text("Hello?")')
        assert.equal(await p.locator('#offline, #retryCall').count(), 0)
      }
      await p.waitForSelector('#ask-row:enabled')
      assert.match(
        await p.innerText('.shiftHead'),
        phone || i === 2 ? /Local/ : /AI call/,
      )
      assert.equal(await p.locator('.person').count(), 12)
      await click('ask-row')
      await p.waitForSelector('#ask-row:disabled')
      const row = (await p.innerText('.callerPanel')).match(/in the \w+ row/)[0]
      if (!phone && i === 1) {
        await click('ask-wave')
        await p.waitForSelector('#deliver')
        assert.match(await p.innerText('.shiftHead'), /Local/)
        assert.doesNotMatch(await p.innerText('.callerPanel'), /student A/)
        assert.match(await p.innerText('.callerPanel'), /waving/)
      } else await click('ask-place')
      await p.waitForSelector('#deliver')
      assert.equal(await p.locator('.askGrid').count(), 0)
      const detail =
        !phone && i === 1
          ? 'waving'
          : (await p.innerText('.callerPanel')).match(/\w+ from the left/)[0]
      const choice = p
        .locator(
          '.person[aria-label*="' + row + '"][aria-label*="' + detail + '"]',
        )
        .first()
      const letter = (await choice.getAttribute('id')).slice(-1)
      if (phone) {
        await choice.tap()
        await click('deliver')
      } else {
        await p.keyboard.press(letter.toLowerCase())
        await p.keyboard.press('Enter')
      }
      await p.waitForSelector('#nextCall')
      assert.equal(await p.locator('.correct').count(), 1)
      if (phone) assert.match(await p.innerText('.callerPanel'), /Handoff/)
      if (i !== 3) await click('nextCall')
    }
    assert.equal(asked.length, phone ? 0 : 9)
    await click('home')
    if (phone)
      assert.equal(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem('bhaiya:locker')).balance,
        ),
        6,
      )
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    'Ravi touch and keyboard shifts, restricted facts, contradictory replies, timeout and automatic fallback passed',
  )
} finally {
  await b.close()
}
