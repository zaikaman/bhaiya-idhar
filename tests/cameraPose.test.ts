import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CameraPose } from '../src/cameraPose'

function frame(hand = 'idle', center = 0.5, width = 0.3) {
  const points = Array.from({ length: 17 }, () => ({
    x: 0,
    y: 0,
    visibility: 0,
  }))
  for (const [i, side] of ['left', 'right'].entries()) {
    const x = center + (i - 0.5) * width
    points[11 + i] = { x, y: 0.5, visibility: 1 }
    const up = hand === side || hand === 'up'
    points[15 + i] = { x, y: up ? 0.2 : 0.8, visibility: 1 }
  }
  return points
}

function session() {
  const camera = new CameraPose()
  let time = 0
  function hold(hand: string, count = 5, center = 0.5) {
    for (let i = 1; i < count; i++)
      camera.read(frame(hand, center), (time += 74))
    return camera.read(frame(hand, center), (time += 74))
  }
  return { hold, missing: (ms: number) => camera.read(undefined, (time += ms)) }
}

test('alternating arms dance on beat three, extend and leave time to freeze', () => {
  for (const [a, b] of [
    ['left', 'right'],
    ['right', 'left'],
  ]) {
    const { hold } = session()
    assert.equal(hold(a), 'wave')
    assert.equal(hold(b), 'wave')
    assert.equal(hold(a), 'dance')
    assert.equal(hold(b), 'dance')
    assert.equal(hold('idle', 13), 'dance')
    assert.equal(hold('idle', 6), 'idle')
  }
})

test('shoulder sway works at different distances and frame rates with wrists out of view', () => {
  for (const width of [0.15, 0.3, 0.6]) {
    for (const interval of [50, 74, 145]) {
      const camera = new CameraPose()
      for (let t = 0; t < 3100; t += interval) {
        const center = 0.5 + width * 0.23 * Math.sin((t * Math.PI) / 480)
        const points = frame('idle', center, width)
        points[15].visibility = points[16].visibility = 0
        const pose = camera.read(points, t)
        if (t < 800) assert.equal(pose, 'idle')
        if (t > 1400) assert.equal(pose, 'dance')
      }
    }
  }
})

test('jitter, a single lean, ordinary waving and both hands up stay distinct', () => {
  const { hold } = session()
  for (const x of [0.5, 0.51, 0.48, 0.51, 0.5, 0.6, 0.5]) {
    assert.equal(hold('idle', 4, x), 'idle')
  }
  for (let i = 0; i < 4; i++) {
    assert.equal(hold('left'), 'wave')
    assert.equal(hold('right', 1), 'wave')
    assert.equal(hold('idle'), 'idle')
  }
  assert.equal(hold('up', 12), 'up')
  assert.equal(hold('idle'), 'idle')
})

test('slow hand changes and tracking gaps cannot finish an old dance', () => {
  const { hold, missing } = session()
  assert.equal(hold('left', 20), 'wave')
  assert.equal(hold('right'), 'wave')
  assert.equal(hold('left'), 'wave')
  assert.equal(missing(340), 'idle')
  assert.equal(hold('right'), 'wave')
  assert.equal(hold('left'), 'wave')
  assert.equal(hold('right'), 'dance')
  assert.equal(missing(150), 'dance')
  assert.equal(missing(200), 'idle')
})
