import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gap, distance, step, type Pose, type World } from '../src/game'
import { snapshot, obstruction } from '../src/scene'
import { local } from '../src/local'
import {
  build,
  generate,
  MidnightRun,
  solvable,
  tactic,
  tease,
} from '../src/madness'
import { compatible, rules, words, type Order, type Rule } from '../src/rules'

const scooter = { pose: 'up', landmark: 'scooter' } as const
const walk = (w: World, n: number, x = 0, z = 0, pose: Pose = 'idle') => {
  w.started = true
  for (let i = 0; i < n; i++) step(w, x, z, pose)
}
function four() {
  const run = new MidnightRun(27)
  for (let i = 0; i < 4; i++) {
    run.win(0, scooter)
    run.next()
  }
  return run
}

test('one loss on simultaneous cold and third miss, a fresh fifth, then sixth', () => {
  const r = four(),
    order = r.order
  r.miss(3, 0)
  r.miss(3, 0)
  r.win(0, scooter)
  assert.deepEqual([r.lives, r.completed, r.points, r.streak], [2, 4, 12, 0])
  const preview = r.preview()
  r.next()
  assert.deepEqual(r.order, preview)
  assert.notEqual(r.order.seed, order.seed)
  assert.notDeepEqual(new Set(r.order.rules), new Set(order.rules))
  assert.equal(r.order.rules.length, 3)
  assert.equal(build(r.order, true).left, build(order, true).left)
  r.win(0, scooter)
  r.next()
  assert.equal(r.order.number, 6)
  r.miss(0, 0)
  r.next()
  r.miss(3, 31)
  r.next()
  assert.equal(r.lives, 0)
  assert.equal(r.completed, 5)
  assert.equal(r.settled, true)
})
test('five perfect deliveries recover one life, capped at three. A miss breaks the chain immediately', () => {
  for (const lives of [2, 3]) {
    const r = four()
    r.lives = lives
    r.win(0, scooter)
    assert.equal(r.restored, lives === 2)
    assert.equal(r.lives, 3)
    assert.equal(r.streak, 0)
  }
  const r = four()
  r.lives = 2
  r.miss(1, 12)
  assert.equal(r.streak, 0)
  r.win(1, scooter)
  assert.deepEqual([r.streak, r.lives, r.points], [0, 2, 14])
})
const ids = Object.keys(rules) as Rule[]
test('each rule and every compatible pair and triple has a walkable gesture-free solution in both layouts', () => {
  assert.equal(ids.length, 12)
  const check = (mix: Rule[]) => {
    if (!compatible(mix)) return
    const seeds = [73, 74, 34, 18, 47, 120, 9, 814]
    assert.ok(
      seeds.some((seed) => {
        const o = { number: 5, rules: mix, seed }
        return solvable(o, true) && solvable(o, false)
      }),
      mix.join('+'),
    )
  }
  for (const [i, a] of ids.entries()) {
    check([a])
    for (let j = i + 1; j < ids.length; j++) {
      check([a, ids[j]])
      for (let k = j + 1; k < ids.length; k++) check([a, ids[j], ids[k]])
    }
  }
  assert(!compatible(['copy', 'silent']))
  assert(!compatible(['auto', 'power']))
  assert(!compatible(['silent', 'friends']))
})
test('seeded orders and fallback layouts are playable and fresh across losses', () => {
  const seen = new Set<Rule>()
  let previous: Order | undefined
  for (let i = 0; i < 140; i++) {
    const number = (i % 14) + 1
    const o = generate(
      number,
      3423 * i,
      i % 3 ? [scooter, scooter] : [],
      previous,
    )
    assert(compatible(o.rules))
    assert.equal(o.rules.length, number % 5 === 0 ? 3 : number < 3 ? 1 : 2)
    assert.notEqual(o.seed, previous?.seed)
    assert(solvable(o, false) && solvable(o, true))
    o.rules.forEach((r) => seen.add(r))
    previous = o
  }
  assert.equal(seen.size, 12)
  for (const seed of [73, 74])
    for (const mix of [
      ['copy', 'friends', 'parking'],
      ['party', 'network', 'rahul'],
    ] as Rule[][])
      for (const n of [1, 2, 3]) {
        const o = { number: 5, seed, rules: mix.slice(0, n) }
        assert(solvable(o, false) && solvable(o, true))
      }
})

test('Rahul takes the scooter after two wins. Old clue is ambiguous, postbox works and restart clears memory', () => {
  const r = new MidnightRun(4)
  function trySpot(right = false) {
    const w = build(r.order, false)
    w.destination = { x: right ? 4.62 : -4.62, z: 2.88 }
    walk(w, 142)
    walk(w, 8, 0, 0, 'up')
    const scene = snapshot(w)
    const hits = local(
      'Hands up by ' + (right ? 'postbox' : 'scooter'),
      scene.people,
      scene.props,
    )!
    assert(hits.includes(scene.answer))
    return { move: tactic(scene), hits: hits.length }
  }
  for (let i = 0; i < 2; i++) {
    const { move, hits } = trySpot()
    assert.equal(hits, 1)
    assert.deepEqual(move, scooter)
    r.win(0, move)
    r.next()
  }
  assert.match(tease(r.order), /roz scooter/)
  assert.equal(trySpot().hits, 2)
  const next = trySpot(true)
  assert.equal(next.hits, 1)
  r.win(1, next.move)
  assert.equal(r.history.at(-1)?.landmark, 'postbox')
  assert.equal(new MidnightRun(4).order.memory, undefined)
  assert.equal(r.preview().memory?.pose, 'up')
})
const street = (...rules: Rule[]) =>
  build({ number: 1, seed: 73, rules }, false)
test('parking, copy delays, rival, two followers, spontaneous poses and silence', () => {
  const w = street('parking')
  const l = w.byId('scooter')
  assert(l.x > 0 && w.byId('postbox').x < 0)
  assert.deepEqual(
    local('scooter', [{ ...l, label: 'A', pose: 'up' }], w.props.reverse()),
    ['A'],
  )
  const copies = street('copy')
  walk(copies, 62, 0, 0, 'up')
  const copying = copies.others.filter((p) => p.pose === 'up').length
  assert(copying > 0 && copying < 11)
  const party = street('party')
  const poses = party.others.map((p) => p.pose)
  walk(party, 100)
  assert.notDeepEqual(
    party.others.map((p) => p.pose),
    poses,
  )
  const silent = street('silent')
  walk(silent, 60, 1, 0, 'dance')
  assert(silent.people.every((p) => p.pose === 'idle'))
  const rivals = street('friends', 'rahul')
  rivals.destination = { x: -4.4, z: 2.9 }
  walk(rivals, 340)
  assert.equal(rivals.claim?.id, 'scooter')
  for (const p of rivals.others.slice(0, 2))
    assert(distance(rivals.me, p) < 2.5)
  assert(gap(rivals.others[2], rivals.byId('scooter')) < 1.8)
})
test('blocked routes, dog frozen in time, hidden candidates and free retakes', () => {
  const closed = street('closed')
  walk(closed, 100, 0, -1)
  assert(closed.me.z > closed.byId('barrier').z)
  const dog = street('dog')
  const scene = snapshot(dog)
  const first = scene.props.find((l) => l.id === 'dog')!
  walk(dog, 100)
  assert(distance(first, dog.byId('dog')) > 2)
  assert.deepEqual(
    local('By Biscuit', [{ ...first, pose: 'idle', label: 'D' }], scene.props),
    ['D'],
  )
  for (const rule of ['auto', 'rain', 'power'] as Rule[]) {
    const w = street(rule)
    const p = w.others[1]
    if (rule === 'auto') {
      w.time = 1.6
      Object.assign(p, { x: 0, z: 0 })
    } else if (rule === 'power') Object.assign(p, { x: -3.45, z: 0 })
    else {
      w.umbrellas.add(w.others[3])
      Object.assign(w.others[3], { x: 3, z: 2 })
      Object.assign(p, { x: 3, z: 0.5 })
    }
    assert(obstruction(w, p))
    Object.assign(w.me, { x: -5.9, z: 0 })
    assert(!snapshot(w).people.some((a) => a.index === w.people.indexOf(p)))
    Object.assign(w.me, { x: p.x, z: p.z })
    assert.throws(() => snapshot(w), /auto|dark|umbrella/)
  }
})
test('bad network counts English, Hinglish, Hindi and punctuation', () => {
  assert.equal(words('Hands up by scooter'), 4)
  assert.equal(words('  I’m   near, the red postbox!'), 5)
  assert.equal(words('मेरे दोनों हाथ ऊपर'), 4)
  assert.equal(words('Black T-shirt ke paas'), 4)
})

test('switching to the postbox beats repeating a learned scooter clue across 800 layouts', () => {
  const wins = { scooter: 0, postbox: 0 }
  for (let i = 0; i < 400; i++) {
    const order = generate(3, i * 7967, [scooter, scooter])
    for (const tall of [false, true]) {
      for (const id of ['scooter', 'postbox'] as const) {
        const w = build(order, tall)
        const target = w.byId(id)
        w.destination = {
          x: target.x - Math.sign(target.x) * (target.w + 0.92),
          z: target.z,
        }
        walk(w, 168)
        walk(w, 8, 0, 0, 'up')
        try {
          const scene = snapshot(w)
          const hits = local('Hands up by ' + id, scene.people, scene.props)
          if (hits?.length === 1 && hits[0] === scene.answer) wins[id]++
        } catch (error) {
          assert.match(
            String(error),
            /overlap|crowd|dark|umbrella|auto|barricade/,
          )
        }
      }
    }
  }
  assert(wins.postbox > 600)
  assert(wins.postbox > wins.scooter * 2)
})
