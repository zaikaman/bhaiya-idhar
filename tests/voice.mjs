import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
const url = process.env.GAME_URL || 'http://127.0.0.1:3000'
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  p.setDefaultTimeout(4500)
  const errors = [],
    sent = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        window.mic = this
      }
      abort() {
        this.aborted = true
      }
      stop() {
        this.stopped = true
      }
    }
    window.dictate = (t) =>
      window.mic.onresult({
        results: [{ 0: { transcript: t }, isFinal: true }],
      })
  })
  await p.route('**/api/status', (r) => r.fulfill({ json: { vision: true } }))
  await p.route('**/api/identify', (r) => {
    const body = r.request().postDataJSON()
    sent.push(body)
    return r.fulfill({
      json: { requestId: body.requestId, mode: 'vision', matches: [] },
    })
  })
  const page = await p.goto(url)
  assert.match(page.headers()['permissions-policy'], /microphone=\(self\)/)
  const tap = (id) => p.tap('#' + id)
  for (const id of [
    'help',
    'hindi',
    'resume',
    'answer',
    'skip',
    'look',
    'talk',
  ])
    await tap(id)
  assert.equal(await p.evaluate(() => window.mic.lang), 'hi-IN')
  assert.equal(await p.isDisabled('#send'), true)
  await p.evaluate(() => window.dictate('पीली स्कूटी के पास'))
  assert.equal(await p.inputValue('#clue'), 'पीली स्कूटी के पास')
  await tap('talk')
  await p.evaluate(() => window.mic.onerror({ error: 'not-allowed' }))
  assert.match(await p.innerText('#notice'), /blocked/)
  assert.equal(await p.inputValue('#clue'), 'पीली स्कूटी के पास')
  assert.equal(await p.isEnabled('#send'), true)
  await tap('talk')
  await tap('pause')
  assert.equal(await p.evaluate(() => window.mic.aborted), true)
  await tap('resume')
  await p.evaluate(() => window.dictate('late result'))
  assert.equal(await p.inputValue('#clue'), 'पीली स्कूटी के पास')
  const box = await p.locator('#talk').boundingBox()
  await p.mouse.move(box.x + 10, box.y + 10)
  await p.mouse.down()
  await p.waitForTimeout(400)
  await p.mouse.up()
  assert.equal(await p.evaluate(() => window.mic.stopped), true)
  await p.evaluate(() => window.dictate('Yellow scooter'))
  await p.fill('#clue', 'Yellow scooter ke paas')
  assert.equal(sent.length, 0)
  await tap('send')
  await p.waitForSelector('.verdict')
  assert.equal(sent.length, 1)
  assert.equal(sent[0].clue, 'Yellow scooter ke paas')
  assert.deepEqual(Object.keys(sent[0]).sort(), [
    'allowedLabels',
    'clue',
    'requestId',
    'sceneDataUrl',
  ])
  assert.deepEqual(errors, [])
  console.log(
    'Speech consent, tap, hold, editing, denial, pause and late result passed',
  )
} finally {
  await b.close()
}
