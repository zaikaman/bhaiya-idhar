export type Pose = 'idle' | 'wave' | 'up' | 'dance'
export type Point = { x: number; z: number }
export type Student = Point & {
  pose: Pose
  delay: number
  changes: { at: number; pose: Pose }[]
  walk: number
  until: number
}
export const names = [
  'The Black T-Shirt Incident',
  'The Great Indian Copycat',
  'Hostel Avengers',
  'The Baraat',
]
export const heat = [50, 40, 35, 30]
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x))
export function shuffle<T>(a: T[], rng = Math.random) {
  for (let i = a.length - 1; i; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function plan(tall: boolean) {
  const X = tall ? 4.35 : 7,
    Z = tall ? 5.35 : 3.45
  return {
    X,
    Z,
    props: [
      { name: 'yellow scooter', x: -X + 0.55, z: Z - 0.6, w: 0.95, d: 0.42 },
      { name: 'red postbox', x: X - 0.6, z: Z - 0.66, w: 0.42, d: 0.42 },
      { name: 'gate', x: 0, z: -Z - 0.52, w: tall ? 1.15 : 2, d: 0.35 },
      { name: 'chai stall', x: X - 1, z: -Z - 0.68, w: 1.63, d: 0.58 },
    ],
  }
}
export type Prop = ReturnType<typeof plan>['props'][number]
export const gap = (p: Point, l: Prop) =>
  Math.hypot(
    Math.max(0, Math.abs(p.x - l.x) - l.w),
    Math.max(0, Math.abs(p.z - l.z) - l.d),
  )
export function create(night = 1, tall = false, rng = Math.random) {
  const { X, Z, props } = plan(tall)
  const slots = tall
    ? [
        [-2.95, -4.5],
        [-0.25, -4.3],
        [2.7, -4.25],
        [-2.55, -1.6],
        [0.3, -1.35],
        [3.1, -1.3],
        [-3, 1.34],
        [-0.35, 1.65],
        [2.55, 1.4],
        [-1.38, 4.5],
        [0.35, 4.8],
        [2.07, 4.45],
      ]
    : [
        [-5.35, -2.7],
        [-2.65, -2.55],
        [0.1, -2.5],
        [2.85, -2.55],
        [5.45, -2.6],
        [-4.3, 0.05],
        [-1.55, 0.15],
        [1.4, 0.05],
        [4.2, 0.1],
        [-2.7, 2.8],
        [0, 2.9],
        [2.7, 2.65],
      ]
  if (tall) {
    slots[6] = [-3.24, 1.14]
    slots[7] = [-1.12, 1.52]
    slots[8] = [3.18, 1.28]
    slots[9] = [1.02, 1.24]
    slots[10] = [-0.89, 4.51]
    slots[11] = [0.99, 4.42]
  }
  if (night === 0) {
    slots[3] = [4.12, -2.9]
    slots[4] = [6.22, -2.65]
    if (tall) {
      slots[3] = [-2.6, -1.6]
      slots[4] = [1.14, -3.98]
      slots[1] = [-0.68, -4.21]
      slots[9] = [0.32, -1.57]
    }
  }
  const people: Student[] = shuffle(slots, rng).map(([x, z]) => ({
    x,
    z,
    pose: 'idle',
    walk: 0,
    changes: [],
    until: 0,
    delay: 0,
  }))
  const me = people.find((p) => Math.abs(p.x) < 2 && Math.abs(p.z) < 2)!
  const others = people
    .filter((p) => p !== me)
    .sort((a, b) => distance(me, a) - distance(me, b))
  others.forEach((p, i) => (p.delay = 0.25 + i * 0.11))
  if (night === 3)
    others.forEach(
      (p, i) => (p.pose = (['dance', 'wave', 'up', 'idle'] as const)[i % 4]),
    )
  return {
    night,
    tall,
    props,
    X,
    Z,
    people,
    me,
    others,
    time: 0,
    left: heat[night],
    started: false,
    signal: 'idle' as Pose,
    lower: 0,
    history: [] as Point[],
    destination: null as Point | null,
    claim: null as Prop | null,
    bait: null as Prop | null,
    reaction: 0,
  }
}
export type World = ReturnType<typeof create>
export const tick = 1 / 60
function move(w: World, p: Student, dx: number, dz: number) {
  const { X, Z, props } = w
  const ok = () => props.every((l) => gap(p, l) > 0.33)
  const { x, z } = p
  p.x = clamp(x + dx, -X, X)
  if (!ok()) p.x = x
  p.z = clamp(z + dz, -Z, Z)
  if (!ok()) p.z = z
  if (p.x !== x || p.z !== z) p.walk += 0.22
  else p.walk = 0
}
function follow(
  w: World,
  p: Student,
  target: Point,
  speed: number,
  stop: number,
) {
  const d = distance(p, target)
  const k = d > stop ? Math.min(d - stop, speed * tick) / d : 0
  move(w, p, (target.x - p.x) * k, (target.z - p.z) * k)
}
export function step(
  w: World,
  x: number,
  z: number,
  pose: Pose,
  relaxed = false,
) {
  const { me, others, night, history } = w
  if (x || z || pose !== 'idle' || w.destination) w.started = true
  if (!w.started) return
  w.time += tick
  const t = w.time
  if (!relaxed) w.left = Math.max(0, w.left - tick)
  if (x || z) w.destination = null
  if (w.destination) {
    follow(w, me, w.destination, 4.5, 0)
    if (distance(me, w.destination) < 0.04 || !me.walk) w.destination = null
  } else {
    const k = (4.5 * tick) / Math.max(1, Math.hypot(x, z))
    move(w, me, x * k, z * k)
  }
  if (w.signal !== pose) {
    w.signal = pose
    w.lower = pose === 'idle' ? t + 0.12 : 0
    if (!w.lower) me.pose = pose
    if (night === 1)
      others.forEach((p, i) => {
        if (pose !== 'idle') {
          p.changes = p.changes.filter((c) => c.pose !== 'idle')
          p.changes.push({ pose, at: t + p.delay })
        } else p.changes.push({ pose, at: t + 2.2 + i * 0.06 })
      })
    if (night === 2) others[0].changes.push({ pose, at: t + 0.7 })
  }
  if (w.lower && t >= w.lower) {
    me.pose = 'idle'
    w.lower = 0
  }
  if (night === 3) {
    // A student gets swept into the rhythm, but stays in the pickup lane.
    others[3].pose = t % 8 > 0.74 && t % 8 < 2.83 ? 'dance' : 'idle'
  }
  if (night === 2) {
    history.push({ x: me.x, z: me.z })
    if (history.length > 66) follow(w, others[1], history.shift()!, 3.65, 1)
    const close = w.props.find((l) => gap(me, l) < 1.8)
    if (close && w.bait !== close) {
      w.bait = close
      w.reaction = t + 1.4
    }
    if (t >= w.reaction) w.claim = w.bait
    if (w.claim) follow(w, others[2], w.claim, 3.4, 0.55)
  }
  others.forEach((p, i) => {
    const c = p.changes[0]
    if (c && t >= c.at && (c.pose !== 'idle' || t >= p.until)) {
      p.pose = c.pose
      p.changes.shift()
      if (night === 1 && p.pose !== 'idle') p.until = t + 2.4
    }
    for (const other of [me, ...others.slice(0, i)]) {
      const d = distance(p, other)
      if (d < 1.09) {
        const amount = Math.min(0.11, 1.09 - d)
        move(
          w,
          p,
          d ? ((p.x - other.x) * amount) / d : amount,
          d ? ((p.z - other.z) * amount) / d : 0,
        )
      }
    }
  })
}
export const parade = (w: World) =>
  w.night === 3 && w.time % 8 < 3
    ? ((w.time % 8) / 3 - 0.5) * (2 * w.X + 8)
    : 99
export const penalty = (count: number) =>
  count === 0 ? 2 : count === 1 ? 5 : 3
