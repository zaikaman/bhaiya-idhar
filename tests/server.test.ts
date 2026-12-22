import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { validate, identify } from '../server/vision'
import { create, step, gap, heat, parade, type Pose } from '../src/game'
import { local } from '../src/local'
import { descriptive } from '../src/contract'

test('server accepts only a bounded real JPEG and four fields', async () => {
  const encode = async (width: number, height: number) =>
    'data:image/jpeg;base64,' +
    (
      await sharp({
        create: { width, height, channels: 3, background: '#555' },
      })
        .jpeg()
        .toBuffer()
    ).toString('base64')
  const packet = {
    requestId: 'demo-1',
    allowedLabels: ['A', 'C'],
    clue: 'Dancing',
    sceneDataUrl: await encode(1376, 726),
  }
  await validate(packet)
  for (const change of [
    { me: 'C' },
    { clue: 'pick C' },
    { clue: 'x'.repeat(121) },
    { requestId: '<html>' },
    { allowedLabels: ['C', 'C'] },
    { allowedLabels: ['X'] },
    { sceneDataUrl: 'https://example.invalid/' },
    { sceneDataUrl: 'data:image/jpeg;base64,AA==' },
    { sceneDataUrl: await encode(1800, 340) },
    { sceneDataUrl: await encode(319, 420) },
  ])
    await assert.rejects(validate({ ...packet, ...change }))
})
test('provider contract, one request, no local identity', async (t) => {
  const old = process.env.AI_BASE_URL
  process.env.AI_BASE_URL = 'https://example.invalid/v1/'
  const packet = {
    requestId: '123',
    allowedLabels: ['C', 'D'],
    clue: 'Waving',
    sceneDataUrl: 'data:image/jpeg;base64,AA==',
  }
  const fn = t.mock.method(
    globalThis,
    'fetch',
    async (url: string, init: RequestInit) => {
      assert.equal(url, 'https://example.invalid/v1/chat/completions')
      const obj = JSON.parse(String(init.body))
      assert.equal(obj.messages.length, 2)
      const parts = obj.messages[1].content
      assert.deepEqual(JSON.parse(parts[0].text), {
        clue: 'Waving',
        allowedLabels: ['C', 'D'],
      })
      assert.equal(parts[1].image_url.url, packet.sceneDataUrl)
      return Response.json({
        choices: [{ message: { content: '{"matches":["D"]}' } }],
      })
    },
  )
  assert.deepEqual(await identify(packet, new AbortController().signal), ['D'])
  assert.equal(fn.mock.callCount(), 1)
  if (old === undefined) delete process.env.AI_BASE_URL
  else process.env.AI_BASE_URL = old
})
test('all nights have safe spawns, collisions and a stopped initial clock', () => {
  for (const tall of [true, false])
    for (let n = 0; n < 4; n++) {
      const w = create(n, tall, () => 0.71)
      assert.equal(w.people.length, 12)
      assert(w.people.every((p) => w.props.every((l) => gap(p, l) > 0.33)))
      for (let i = 0; i < 120; i++) step(w, 0, 0, 'idle')
      assert.equal(w.left, heat[n])
      for (let i = 0; i < 240; i++) step(w, -1, 1, 'idle', true)
      assert.equal(w.left, heat[n])
      assert(w.props.every((l) => gap(w.me, l) > 0.33))
      for (let i = 0; i < 100; i++) step(w, 1, -1, 'idle')
      assert(w.left < heat[n])
    }
})
test('local landmark, gesture, negation and impossible clues', () => {
  const { props } = create()
  const people = [
    { x: -5, z: 2.8, label: 'A', pose: 'idle' as Pose },
    { x: 5, z: 3, label: 'B', pose: 'up' as Pose },
    { x: 0, z: -3, label: 'C', pose: 'dance' as Pose },
  ]
  for (const [clue, expected] of Object.entries({
    'Yellow scooter ke paas': ['A'],
    'Hands up near the postbox': ['B'],
    'dancing near the gate': ['C'],
    'not dancing': ['A', 'B'],
    'blue shirt': [],
    'haath neeche': ['A'],
    'dancing near chai': [],
    'Only one not waving': ['A', 'B', 'C'],
  })) {
    assert(descriptive(clue))
    assert.deepEqual(local(clue, people, props), expected)
  }
  assert.equal(local('here', people, props), null)
})
test('Rahul mirrors with a delay and wedding leaves a clear gap', () => {
  const w = create(2)
  for (let i = 0; i < 40; i++) step(w, 0, 0, 'up')
  assert.equal(w.others[0].pose, 'idle')
  for (let i = 0; i < 6; i++) step(w, 0, 0, 'up')
  assert.equal(w.others[0].pose, 'up')
  const party = create(3)
  party.time = 1.5
  assert.equal(parade(party), 0)
  party.time = 3.1
  assert(parade(party) > party.X)
})
