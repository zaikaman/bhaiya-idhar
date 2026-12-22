import { gap, type Pose, type Prop, type Point } from './game'
export type Subject = Point & { pose: Pose; label: string; index?: number }
const places = {
  scooter: /scoot|yellow|scooty|peel[ia]/,
  postbox: /post|mail|\bred\b|laal/,
  gate: /gate|entrance/,
  chai: /chai|tea|stall|tapri/,
  dog: /dog|biscuit|puppy|kutta|कुत्त/,
  barrier: /barrier|barricade|roadblock/,
}

export const namesPlace = (clue: string, l: Prop) =>
  places[l.id].test(clue.toLowerCase())
export function local(clue: string, people: Subject[], props: Prop[]) {
  const s = clue
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/दोनों हाथ/g, 'both hands')
    .replace(/हाथ ऊपर/g, 'hands up')
    .replace(/हाथ नीचे/g, 'hands down')
    .replace(/हिला\S*|वेव\S*/g, 'waving')
    .replace(/नहीं/g, 'nahi')
    .replace(/नाच\S*|डांस\S*/g, 'dance')
    .replace(/स्कूट\S*|पीली/g, 'scooter')
    .replace(/पोस्ट\S*|लाल/g, 'postbox')
    .replace(/चाय/g, 'chai')
    .replace(/गेट/g, 'gate')
    .replace(/काला|काली/g, 'black')
  const checks: ((p: Subject) => boolean)[] = []
  const neg = '(?:not|isnt|dont|no|nahi|nahin|without)'
  const poses: [Pose, string][] = [
    ['wave', 'wav(?:e|ing)|hila\\w*|one hand'],
    [
      'up',
      'both (?:my )?(?:arms|hands)|hands up|arms up|dono haath|haath upar',
    ],
    ['dance', 'danc\\w*|naach\\w*'],
    ['idle', 'hands down|arms down|haath neeche|still|idle|not moving'],
  ]
  for (const [pose, pat] of poses) {
    if (new RegExp(pat).test(s)) {
      const no = new RegExp(
        neg + ' (?:the one )?(?:' + pat + ')|(?:' + pat + ') (?:nahi|nahin)',
      ).test(s)
      checks.push((p) => (p.pose === pose) !== no)
    }
  }
  props.forEach((l) => {
    const r = places[l.id]
    if (r.test(s)) {
      const no = /not (?:near|by|next)|away from/.test(
        s.slice(Math.max(0, s.search(r) - 20), s.search(r)),
      )
      checks.push((p) => gap(p, l) <= 1.8 !== no)
    }
  })
  if (/black|kaal[ai]|kala/.test(s))
    checks.push(() => !/not (?:in |wearing )?(?:a )?black/.test(s))
  if (/cent(?:er|re)|middle/.test(s))
    checks.push((p) => Math.hypot(p.x, p.z) < 2)
  if (/leftmost|far left/.test(s))
    checks.push((p) => people.every((a) => a.x >= p.x))
  if (/rightmost|far right/.test(s))
    checks.push((p) => people.every((a) => a.x <= p.x))
  if (
    /\b(?:blue|green|pink|white|purple|orange|red|yellow) (?:(?:t.?)?shirt|kurta|hat|jacket)\b/.test(
      s,
    )
  )
    return []
  return checks.length
    ? people.filter((p) => checks.every((f) => f(p))).map((p) => p.label)
    : null
}
