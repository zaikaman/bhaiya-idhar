import type { Scene } from './scene'
import { words } from './rules'
import { get, read, save } from './storage'

export const ranks: [number, string][] = [
  [1, 'Hungry Fresher'],
  [5, 'Regular Customer'],
  [10, 'Midnight Menace'],
  [15, 'Swiggy Scholar'],
  [25, 'Hostel Celebrity'],
  [50, 'Gate 3 Legend'],
  [100, 'Ravi’s Best Friend'],
]
export const rank = (best: number) =>
  ranks.filter(([n]) => best >= n).at(-1)?.[1] ?? 'New arrival'
export const badges = {
  introvert: ['Introvert', 'Win with your hands down.'],
  lead: ['Main Character', 'Stand out among at least two dancers.'],
  bard: ['Shakespeare', 'Win with one word.'],
  crowd: ['Wrong Number', 'Match all twelve students in one shot.'],
  trust: ['Bhai Trust Me', 'Win five straight pickups on clue one.'],
  larper: [
    'Professional LARPer',
    'Use a camera pose and dictate the winning clue.',
  ],
}
export type Badge = keyof typeof badges
export const items = {
  original: ['Gate 3', 'menu', 0],
  sunrise: ['Samosa sunrise', 'menu', 12],
  chase: ['Monsoon chase', 'menu', 24],
  paper: ['Classic', 'receipt', 0],
  chai: ['Cutting chai', 'receipt', 5],
  blue: ['Night shift', 'receipt', 9],
} as const
export type Item = keyof typeof items
export type Profile = {
  best: number
  balance: number
  badges: Badge[]
  owned: Item[]
  menu: Item
  receipt: Item
  paid: string[]
}
export function profile(): Profile {
  const state = read<Profile>('locker', {
    best: 0,
    balance: 0,
    badges: [],
    owned: ['original', 'paper'],
    menu: 'original',
    receipt: 'paper',
    paid: [],
  })
  // Existing records count towards reputation, never towards spendable currency.
  for (const source of ['live', 'local'])
    for (const clock of ['timed', 'untimed'])
      state.best = Math.max(
        state.best,
        Number(get('midnight:' + source + ':' + clock)) || 0,
      )
  if (
    ['AI vision', 'Local practice'].some((m) =>
      [true, false].some((r) => Number(get('best' + m + r)) > 0),
    )
  )
    state.best = Math.max(state.best, 4)
  return state
}
const store = (p: Profile) => save('locker', JSON.stringify(p))
export function equip(id: Item) {
  const p = profile()
  const [, kind, cost] = items[id]
  if (!p.owned.includes(id)) {
    if (p.balance < cost) return false
    p.balance -= cost
    p.owned.push(id)
  }
  p[kind] = id
  store(p)
  return true
}
export function achievements(
  scene: Scene,
  clue: string,
  streak: number,
  performed: boolean,
) {
  const me = scene.people.find((p) => p.label === scene.answer)!
  const earned: Badge[] = []
  if (me.pose === 'idle') earned.push('introvert')
  if (scene.people.filter((p) => p !== me && p.pose === 'dance').length >= 2)
    earned.push('lead')
  if (words(clue) === 1) earned.push('bard')
  if (streak >= 5) earned.push('trust')
  if (performed) earned.push('larper')
  return earned
}
export function award(
  id: string,
  points: number,
  deliveries: number,
  earned: Badge[] = [],
) {
  const p = profile(),
    news: string[] = []
  if (points && p.paid.includes(id)) return news
  if (points) {
    p.balance += points
    // A settled order cannot be revisited after leaving its run.
    p.paid = [...p.paid.slice(-31), id]
  }
  if (deliveries > p.best) {
    if (rank(deliveries) !== rank(p.best)) news.push(rank(deliveries))
    p.best = deliveries
  }
  for (const badge of earned)
    if (!p.badges.includes(badge)) {
      p.badges.push(badge)
      news.push(badges[badge][0])
    }
  store(p)
  return news
}
