import { gap, type Pose, type Prop, type Point } from './game'
export type Subject = Point & { pose: Pose; label: string; index?: number }
export function local(clue: string, people: Subject[], props: Prop[]) {
  const s = clue.toLowerCase().replace(/['’]/g, '')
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
  ;[
    /scoot|yellow|scooty|peel[ia]/,
    /post|mail|red|laal/,
    /gate|entrance/,
    /chai|tea|stall|tapri/,
  ].forEach((r, i) => {
    if (r.test(s)) {
      const no = /not (?:near|by|next)|away from/.test(
        s.slice(Math.max(0, s.search(r) - 20), s.search(r)),
      )
      checks.push((p) => gap(p, props[i]) <= 1.8 !== no)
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
