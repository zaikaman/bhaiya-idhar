import test from 'node:test'
import assert from 'node:assert/strict'
import {
  deck,
  today,
  commit,
  restore,
  fresh,
  active,
  saved,
  shareText,
  settle,
  sum,
} from '../src/daily'
import { build, solvable } from '../src/madness'
import {
  rank,
  award,
  equip,
  profile,
  achievements,
  ranks,
} from '../src/progress'
import { step } from '../src/game'
import { seeded } from '../src/rules'
import { snapshot } from '../src/scene'
import { Call } from '../src/rider'
import { validQuestion, replies } from '../src/caller'
import { student } from '../server/student'
import { save } from '../src/storage'

const day = '2027-03-10'
test('UTC deck is deterministic and every order has a gesture-free solution', () => {
  assert.equal(today(new Date(day + 'T02:00:00+05:30')), '2027-03-09')
  const a = deck(day)
  assert.equal(a.length, 10)
  assert.deepEqual(a, deck(day))
  assert.notDeepEqual(a, deck('2027-03-11'))
  for (const o of a) assert.ok(solvable(o, true))
})
test('reload retains moving actors, heat, missed clues, locked date and fallback', () => {
  const d = fresh(day, false, false),
    orders = deck(day)
  assert.equal(saved(day), undefined)
  for (const value of [3, 2, 1, 0, 3, 1])
    settle(d, d.scores.length + 1, value, 'Dance')
  const w = build(orders[6], true)
  for (let i = 0; i < 40; i++) step(w, -1, 0, 'wave')
  d.failures = 1
  assert.ok(commit(d, w))
  const next = '2027-03-11',
    resume = active(next)!
  assert.equal(resume.day, day)
  assert.equal(resume.failures, 1)
  const again = build(orders[6], true)
  restore(resume, again)
  for (const board of [w, again])
    for (let i = 0; i < 130; i++) step(board, 0, 0, 'idle')
  assert.deepEqual(again.people, w.people)
  assert.equal(again.left, w.left)
  assert.equal(again.me, again.people[w.people.indexOf(w.me)])
  resume.local = true
  assert.ok(commit(resume, again))
  assert.equal(commit(d, w), false)
  for (let i = 7; i <= 10; i++) {
    assert.ok(settle(resume, i, 3, 'Private clue'))
    assert.equal(settle(resume, i, 3, 'Again'), false)
    assert.ok(commit(resume))
  }
  assert.equal(active(next), undefined)
  assert.equal(sum(resume.scores), 22)
  assert.doesNotMatch(shareText(resume), /Private clue/)
  assert.match(shareText(resume, true), /Private clue/)
  assert.match(shareText(resume), /Local · Timed/)
  const replay = fresh(day, true, true)
  for (let i = 1; i <= 10; i++) settle(replay, i, 3, 'Perfect')
  assert.equal(sum(replay.scores), 30)
  assert.equal(commit(replay), false)
  assert.equal(sum(saved(day)!.scores), 22)
  assert.match(shareText(replay), /Local · Untimed/)
})
test('old scores count only for rank, awards and equipment are idempotent and cannot alter a photo', () => {
  save('midnight:live:timed', '14')
  assert.equal(profile().best, 14)
  assert.equal(profile().balance, 0)
  for (const [count, name] of ranks) assert.equal(rank(count), name)
  assert.equal(equip('chai'), false)
  const w = build(deck(day)[0], true),
    before = snapshot(w, seeded(1))
  const scene = {
    ...before,
    people: before.people.map((p) => ({
      ...p,
      pose: p.label === before.answer ? ('idle' as const) : ('dance' as const),
    })),
  }
  assert.deepEqual(achievements(scene, 'Still', 5, false), [
    'introvert',
    'lead',
    'bard',
    'trust',
  ])
  assert.ok(achievements(before, 'Two words', 1, true).includes('larper'))
  award('order-1', 3, 15, ['crowd'])
  award('order-1', 3, 15, ['crowd'])
  award('order-2', 2, 16, ['trust'])
  assert.equal(profile().balance, 5)
  assert.deepEqual(profile().badges, ['crowd', 'trust'])
  assert.equal(equip('chai'), true)
  assert.equal(equip('chai'), true)
  assert.equal(profile().balance, 0)
  assert.equal(profile().receipt, 'chai')
  assert.equal(JSON.stringify(snapshot(w, seeded(1))), JSON.stringify(before))
})
test('fixed caller, stale and conflicting replies, gesture changes and exactly one delivery', () => {
  for (const tall of [true, false])
    for (let i = 0; i < 80; i++) {
      const c = new Call(3, tall, i)
      const initial = c.answer
      const hello = c.ask('hello', 'one')!
      assert.ok(validQuestion(hello))
      const leaked = { ...hello, target: initial }
      assert.equal(validQuestion(leaked), false)
      assert.equal(validQuestion({ ...hello, fact: 'I am B' }), false)
      assert.equal(c.pick(initial), false)
      assert.ok(c.accept(hello))
      const wave = c.ask('wave', 'two')!
      assert.equal(wave.fact, 'waving')
      assert.equal(c.target.pose, 'wave')
      assert.equal(c.accept(hello), false)
      assert.equal(c.accept(wave, 'I am C, dancing'), false)
      assert.ok(c.accept(wave))
      assert.equal(c.ask('wave', 'again'), undefined)
      const dance = c.ask('dance', 'three')!
      assert.equal(c.target.pose, 'dance')
      c.accept(dance)
      assert.equal(c.left, 0)
      assert.equal(c.answer, initial)
      assert.equal(c.ask('up', 'four'), undefined)
      assert.ok(c.pick(initial))
      assert.ok(c.deliver())
      assert.equal(c.points, 2)
      assert.equal(c.deliver(), false)
      assert.equal(c.pick('F'), false)
      const info = c.describe(c.target)
      assert.equal(
        c.world.people.filter(
          (p) =>
            c.describe(p).row === info.row &&
            c.describe(p).place === info.place,
        ).length,
        1,
      )
    }
})
test('student service sends only the scoped fact and rejects invented claims', async (t) => {
  const c = new Call(1, false, 82),
    packet = c.ask('hello', 'first')!
  const old = process.env.AI_BASE_URL
  process.env.AI_BASE_URL = 'https://example.invalid/v1'
  let line = 'I am F'
  t.mock.method(globalThis, 'fetch', async (_: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body))
    assert.deepEqual(Object.keys(JSON.parse(body.messages[1].content)).sort(), [
      'fact',
      'lines',
      'personality',
      'question',
    ])
    return Response.json({ choices: [{ message: { content: line } }] })
  })
  try {
    const signal = new AbortController().signal
    await assert.rejects(student(packet, signal))
    line = replies(packet)[2]
    assert.equal(await student(packet, signal), line)
  } finally {
    if (old === undefined) delete process.env.AI_BASE_URL
    else process.env.AI_BASE_URL = old
  }
})
