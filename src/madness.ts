import { create, distance, gap, landmarks, shuffle, step } from './game'
import {
  compatible,
  rules,
  seeded,
  type Order,
  type Rule,
  type Tactic,
} from './rules'
import { snapshot, type Scene } from './scene'
import { local, namesPlace } from './local'

export const size = (number: number) =>
  number % 5 === 0 ? 3 : number >= 3 ? 2 : 1
export const build = (order: Order, tall: boolean) =>
  create(-1, tall, seeded(order.seed), order)

function remember(history: Tactic[]) {
  const [a, b] = history.slice(-2)
  if (!b) return
  const landmark = a.landmark === b.landmark ? b.landmark : undefined
  const side = a.side === b.side ? b.side : undefined
  const pose = a.pose === b.pose && b.pose !== 'idle' ? b.pose : undefined
  if (landmark || pose || side) return { landmark, pose, side }
}

export function tease(order: Order) {
  const m = order.memory
  if (m?.landmark) {
    const place =
      m.landmark === 'chai' ? 'chai' : landmarks[m.landmark].split(' ').at(-1)
    return 'Bhai, roz ' + place + ' ke paas? Rahul got there first!'
  }
  if (m?.side) return 'Same side, bhai? Rahul’s on the ' + m.side + ' now!'
  if (m?.pose)
    return {
      dance: 'Same dance, bhai? Rahul learnt the steps!',
      wave: 'Phir se wave? Rahul’s been practising.',
      up: 'Haath upar again? Rahul knows that one!',
      idle: '',
    }[m.pose]
  return ''
}

export function tactic(scene: Scene, clue = ''): Tactic {
  const me = scene.people.find((p) => p.label === scene.answer)!
  const nearby = scene.props
    .filter((l) => gap(me, l) <= 1.8)
    .sort((a, b) => gap(me, a) - gap(me, b))
  const nearest = nearby.find((l) => namesPlace(clue, l)) ?? nearby[0]
  if (/far left|leftmost/i.test(clue)) return { pose: me.pose, side: 'left' }
  if (/far right|rightmost/i.test(clue)) return { pose: me.pose, side: 'right' }
  return { pose: me.pose, landmark: nearest?.id }
}

// Walk a candidate lane at the actual simulation rate, including pursuers,
// moving occluders and label placement. Require a gesture-free solution.
export function solvable(order: Order, tall: boolean) {
  const start = build(order, tall)
  if (
    start.people.some((p) =>
      start.props.some((l) => l.id !== 'dog' && gap(p, l) <= 0.33),
    )
  )
    return false
  if (
    order.memory?.landmark &&
    gap(start.others[2], start.byId(order.memory.landmark)) > 1.8
  )
    return false
  if (order.memory?.landmark) {
    try {
      const { people } = snapshot(start, seeded(1))
      if (
        !people.some((p) => p.index === start.people.indexOf(start.others[2]))
      )
        return false
    } catch {
      return false
    }
  }
  if (start.others.some((p) => distance(p, start.me) < 1)) return false
  for (const side of [-1, 1]) {
    const w = build(order, tall)
    for (let i = 1; i <= 132; i++) {
      step(w, side, 0, 'idle')
      if (i % 12 || Math.abs(w.me.x) < w.X - 1.1) continue
      try {
        const scene = snapshot(w, seeded(1))
        if (scene.people.length < 3) continue
        const hits = local(
          side < 0 ? 'Far left' : 'Far right',
          scene.people,
          scene.props,
        )
        if (hits?.length === 1 && hits[0] === scene.answer) return true
      } catch {
        /* Keep walking through a blocked view. */
      }
    }
  }
  return false
}
const all = Object.keys(rules) as Rule[]
const signature = (mix: Rule[]) => [...mix].sort().join(',')
const alternatives: Rule[][] = [
  ['copy', 'friends', 'parking'],
  ['party', 'network', 'rahul'],
  ['dog', 'network', 'friends'],
]
export function generate(
  number: number,
  seed: number,
  history: Tactic[] = [],
  previous?: Order,
): Order {
  const random = seeded(seed)
  const memory = remember(history)
  const count = size(number)
  const recent = previous?.rules ?? []
  for (let i = 0; i < 24; i++) {
    const fallback = i >= 18
    const deck = fallback
      ? alternatives[i % 3]
      : shuffle(
          number <= 2 ? (['parking', 'copy', 'rahul'] as Rule[]) : [...all],
          random,
        )
    const mix = deck.slice(0, count)
    if (!compatible(mix) || signature(mix) === signature(recent)) continue
    if (!fallback && i < 7 && mix.some((r) => recent.includes(r))) continue
    const recall = memory && { ...memory }
    if (
      recall &&
      ((recall.landmark === 'dog' && !mix.includes('dog')) ||
        (recall.landmark === 'barrier' && !mix.includes('closed')))
    )
      delete recall.landmark
    if (recall?.pose && mix.includes('silent')) continue
    if (recall?.side && mix.includes('rahul')) continue
    const order: Order = {
      number,
      seed: (seed + i) >>> 0,
      rules: mix,
      memory: recall,
    }
    if (
      order.seed !== previous?.seed &&
      solvable(order, false) &&
      solvable(order, true)
    )
      return order
  }
  // Fixed, independently tested lanes, even if the random stream is unlucky.
  const safe = alternatives.find(
    (m) => signature(m.slice(0, count)) !== signature(recent),
  )!
  return {
    number,
    seed: previous?.seed === 73 ? 74 : 73,
    rules: safe.slice(0, count),
  }
}

export class MidnightRun {
  lives = 3
  streak = 0
  points = 0
  restored = false
  history: Tactic[] = []
  order: Order
  settled = false
  get completed() {
    return this.history.length
  }

  constructor(seed: number) {
    this.order = generate(1, seed)
  }
  preview() {
    return generate(
      this.completed + 1,
      (this.order.seed + 0x9e3779b9) >>> 0,
      this.history,
      this.order,
    )
  }
  next() {
    if (!this.lives || !this.settled) return
    this.order = this.preview()
    this.settled = false
    this.restored = false
  }
  // Only accepted guesses and the active-play clock can settle an order.
  miss(failures: number, seconds: number) {
    if (this.settled) return
    this.streak = 0
    if (failures < 3 && seconds > 0) return
    this.lives--
    this.settled = true
  }
  win(failures: number, move: Tactic) {
    if (this.settled) return
    this.settled = true
    this.history.push(move)
    this.points += 3 - failures
    this.streak = failures ? 0 : this.streak + 1
    if (this.streak === 5) {
      this.streak = 0
      if (this.lives < 3) {
        this.restored = true
        this.lives++
      }
    }
  }
}
