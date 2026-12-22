import { step, type World, type Landmark } from './game'
import { generate, build } from './madness'
import { snapshot } from './scene'
import { seeded } from './rules'
import type { Order, Tactic } from './rules'
import { get, read, save } from './storage'

export const today = (date = new Date()) => date.toISOString().slice(0, 10)
const version = 'G3-v1'
export const challenge = (day: string) => version + '-' + day
const key = (day: string) => 'daily:' + challenge(day)
export const sum = (scores: number[]) => scores.reduce((a, b) => a + b, 0)

// No personal history feeds this deck. Rahul gets the same script for everyone.
function holdsEdge(order: Order, side: 'left' | 'right') {
  if (order.memory?.side !== side) return false
  const w = build(order, true)
  const sign = side === 'left' ? -1 : 1
  for (let i = 0; i < 132; i++) step(w, sign, 0, 'idle')
  try {
    const scene = snapshot(w, seeded(order.seed))
    return scene.people.some(
      (p) => p.label !== scene.answer && p.x === sign * w.X,
    )
  } catch {
    return false
  }
}
export function deck(day: string) {
  let seed = 2166136261
  for (const c of challenge(day))
    seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0
  const traps: Record<number, Tactic> = {
    3: { landmark: 'scooter', pose: 'up' },
    5: { side: 'left', pose: 'idle' },
    7: { landmark: 'postbox', pose: 'wave' },
    9: { side: 'right', pose: 'idle' },
    10: { landmark: 'scooter', pose: 'up' },
  }
  const orders: Order[] = []
  for (let n = 1; n <= 10; n++) {
    seed = (seed + 0x9e3779b9) >>> 0
    const trap = traps[n]
    const draw = (salt: number) =>
      generate(n, (seed + salt) >>> 0, trap ? [trap, trap] : [], orders.at(-1))
    let order = draw(0)
    // Prefer a visible rival who keeps his spot even after a straight sprint.
    if (trap?.side)
      for (let i = 1; i <= 12 && !holdsEdge(order, trap.side); i++)
        order = draw(i * 1013)
    orders.push(order)
  }
  return orders
}

// Preserve references into the freshly seeded cast and landmarks on restore.
function checkpoint(w: World) {
  const {
    people,
    props,
    time,
    left,
    signal,
    lower,
    history,
    reaction,
    started,
  } = w
  return {
    people,
    props,
    time,
    left,
    signal,
    lower,
    history,
    reaction,
    started,
    claim: w.claim?.id,
    bait: w.bait?.id,
  }
}
export type Daily = {
  day: string
  local: boolean
  relaxed: boolean
  scores: number[]
  failures: number
  bestClue: string
  revision: number
  street?: ReturnType<typeof checkpoint>
}
export function fresh(day: string, local: boolean, relaxed: boolean): Daily {
  return {
    day,
    local,
    relaxed,
    scores: [],
    failures: 0,
    bestClue: '',
    revision: 0,
  }
}
export const saved = (day: string) =>
  read<Daily | undefined>(key(day), undefined)
export function active(day = today()) {
  const pending = get('inProgress')
  const old = pending && saved(pending)
  return old && old.scores.length < 10 ? old : saved(day)
}
export function restore(d: Daily, w: World) {
  if (!d.street) return
  const { people, props, claim, bait, ...state } = d.street
  const ref = (id?: Landmark) => (id ? w.byId(id) : null)
  Object.assign(w, state, { claim: ref(claim), bait: ref(bait) })
  people.forEach((p, i) => Object.assign(w.people[i], p))
  props.forEach((p, i) => Object.assign(w.props[i], p))
}
// Refuse to overwrite a finished score or a newer checkpoint from another tab.
export function commit(d: Daily, w?: World) {
  const prior = saved(d.day)
  if (prior?.scores.length === 10 || (prior?.revision ?? 0) !== d.revision)
    return false
  d.street = w ? checkpoint(w) : undefined
  d.revision++
  save(key(d.day), JSON.stringify(d))
  if (d.scores.length < 10) save('inProgress', d.day)
  else if (get('inProgress') === d.day) save('inProgress', '')
  return true
}
export function settle(d: Daily, number: number, points: number, clue: string) {
  if (d.scores.length + 1 !== number || number > 10) return false
  if (points > 0 && points >= Math.max(0, ...d.scores)) d.bestClue = clue
  d.scores.push(points)
  d.failures = 0
  d.street = undefined
  return true
}
export const dailyMode = (d: Daily) =>
  (d.local ? 'Local' : 'Live') + ' · ' + (d.relaxed ? 'Untimed' : 'Timed')
export function shareText(d: Daily, include = false, link = '') {
  return [
    'Bhaiya, Idhar! · Daily 10',
    challenge(d.day) + ' · ' + dailyMode(d),
    sum(d.scores) + '/30 samosas',
    d.scores.join(' · '),
    include && d.bestClue ? 'Best clue “' + d.bestClue + '”' : '',
    'Can you beat me at Gate 3?',
    link,
  ]
    .filter(Boolean)
    .join('\n')
}
