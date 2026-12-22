import type { Landmark, Pose } from './game'

// The first line fits the HUD. The second is Ravi's tip on the street.
export const rules = {
  parking: [
    'Wrong Parking',
    'The scooter and postbox have moved. Check both sides.',
  ],
  copy: [
    'Photocopy Shop',
    'They copy in waves. Drop your pose before they do.',
  ],
  rahul: [
    'Rahul Strikes Again',
    'Rahul wants your spot. Lead him away, then double back.',
  ],
  party: ['Freshers’ Party', 'The freshers keep switching poses. Catch a gap!'],
  friends: [
    'Best Friends Forever',
    'Two roommates on your tail. Turn sharply!',
  ],
  silent: [
    'Silent Hostel',
    'Warden’s awake. No gestures. Find a spot of your own.',
  ],
  network: ['Bad Network', 'Four words max. Even my Wi-Fi is hungry.'],
  closed: [
    'Gate Closed',
    'Go around the barricade. The guard’s on a chai break.',
  ],
  dog: ['Hostel Dog', 'Follow Biscuit! You can use the dog in a clue.'],
  power: ['Power Cut', 'Find a pool of light. I can’t see you in the dark.'],
  rain: ['Mumbai Monsoon', 'Watch the umbrellas. They can hide you from me.'],
  auto: ['Auto Rickshaw', 'Meter’s running! Wait for the auto to pass.'],
} as const
export type Rule = keyof typeof rules
export type Tactic = {
  pose: Pose
  landmark?: Landmark
  side?: 'left' | 'right'
}
export type Order = {
  number: number
  seed: number
  rules: Rule[]
  memory?: Partial<Tactic>
}
export function compatible(mix: Rule[]) {
  const count = (...ids: Rule[]) => ids.filter((id) => mix.includes(id)).length
  return (
    new Set(mix).size === mix.length &&
    mix.length >= 1 &&
    mix.length <= 3 &&
    count('power', 'rain', 'auto') <= 1 &&
    count('copy', 'party', 'silent') <= 1 &&
    !(mix.includes('silent') && count('friends', 'rahul')) &&
    !(mix.includes('power') && mix.includes('dog'))
  )
}
export const words = (clue: string) =>
  clue.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’\-][\p{L}\p{M}\p{N}]+)*/gu)
    ?.length ?? 0

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
