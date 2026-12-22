import type { Order, Rule } from './rules'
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
export const landmarks = {
  scooter: 'yellow scooter',
  postbox: 'red postbox',
  gate: 'gate',
  chai: 'chai stall',
  dog: 'hostel dog',
  barrier: 'barricade',
}
export type Landmark = keyof typeof landmarks
export type Prop = Point & { id: Landmark; name: string; w: number; d: number }
function prop(id: Landmark, x: number, z: number, w: number, d: number): Prop {
  return { id, name: landmarks[id], x, z, w, d }
}
export function plan(tall: boolean) {
  const X = tall ? 4.35 : 7,
    Z = tall ? 5.35 : 3.45
  return {
    X,
    Z,
    props: [
      prop('scooter', -X + 0.55, Z - 0.6, 0.95, 0.42),
      prop('postbox', X - 0.6, Z - 0.66, 0.42, 0.42),
      prop('gate', 0, -Z - 0.52, tall ? 1.15 : 2, 0.35),
      prop('chai', X - 1, -Z - 0.68, 1.63, 0.58),
    ],
  }
}
export const gap = (p: Point, l: Prop) =>
  Math.hypot(
    Math.max(0, Math.abs(p.x - l.x) - l.w),
    Math.max(0, Math.abs(p.z - l.z) - l.d),
  )
export function create(
  night = 1,
  tall = false,
  rng = Math.random,
  order?: Order,
) {
  const { X, Z, props } = plan(tall)
  const rules: Rule[] = order?.rules ?? []
  const byId = (id: Landmark) => props.find((l) => l.id === id)!
  const scooter = byId('scooter'),
    postbox = byId('postbox')
  if (rules.includes('parking')) {
    const variant = Math.floor(rng() * 3)
    scooter.x = X - 0.68
    postbox.x = -X + 0.55
    if (variant === 1) postbox.z = tall ? -2.9 : -1.35
    if (variant === 2) scooter.z = tall ? -2.9 : -1.35
  }
  if (rules.includes('closed'))
    props.push(prop('barrier', 0, tall ? -2.9 : -1.28, tall ? 1.8 : 2.4, 0.15))
  if (rules.includes('dog')) props.push(prop('dog', 0, 2.15, 0.52, 0.22))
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
  if (order) {
    for (const slot of slots) {
      const dx = (rng() - 0.5) * 0.62,
        dz = (rng() - 0.5) * 0.44
      const point = { x: slot[0] + dx, z: slot[1] + dz }
      if (props.every((l) => l.id === 'dog' || gap(point, l) > 0.45)) {
        slot[0] = point.x
        slot[1] = point.z
      }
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
  const umbrellas = new Set<Student>()
  const rival = others[2]
  const reserved = order?.memory?.landmark
  if (order) {
    const poses: Pose[] = shuffle(['up', 'wave', 'dance'] as Pose[], rng)
    if (!rules.includes('silent')) {
      others.forEach((p, i) => {
        if (rules.includes('party') || i < Math.min(7, order.number - 1))
          p.pose = poses[i % 3]
        p.delay = 0.26 + i * 0.135 + rng() * 0.17
      })
      if (order.memory?.pose) rival.pose = order.memory.pose
    }
    if (order.memory?.side) {
      rival.x = order.memory.side === 'left' ? -X : X
      rival.z = 0
    }
    if (reserved) {
      const l = byId(reserved)
      // Claim a visible spot beside the landmark before the player moves.
      const spots = [
        ...(rules.includes('power') &&
        (reserved === 'scooter' || reserved === 'postbox')
          ? [{ x: l.x, z: l.z - 1.92 }]
          : []),
        { x: l.x - Math.sign(l.x) * (l.w + 0.83), z: l.z },
        { x: l.x, z: l.z + (l.z > 0 ? -1 : 1) * (l.d + 0.94) },
        { x: l.x + 1, z: l.z + 1.5 },
        { x: l.x - 1, z: l.z + 1.5 },
      ]
      const spot = spots.find(
        (a) =>
          Math.abs(a.x) <= X &&
          Math.abs(a.z) <= Z &&
          props.every((b) => b.id === 'dog' || gap(a, b) > 0.38) &&
          distance(me, a) > 1.1,
      )
      if (spot) Object.assign(rival, spot)
    }
    if (rules.includes('rain')) {
      // Select by cast index, never by who the player controls.
      people.forEach((p, i) => {
        if (i % 3 === 0) umbrellas.add(p)
      })
    }
  }
  const duration = order
    ? Math.max(
        17,
        38 - (order.number - 1) * 2 - (order.number % 5 === 0 ? 5 : 0),
      )
    : heat[night]
  return {
    night,
    order,
    rules,
    byId,
    umbrellas,
    duration,
    tall,
    props,
    X,
    Z,
    people,
    me,
    others,
    time: 0,
    left: duration,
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
  const ok = () => props.every((l) => l.id === 'dog' || gap(p, l) > 0.33)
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
  if (w.rules.includes('silent')) pose = 'idle'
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
    if (night === 1 || w.rules.includes('copy'))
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
  if (w.rules.includes('party')) {
    others.forEach((p, i) => {
      if (p === others[2] && w.order?.memory) return
      p.pose = (['wave', 'dance', 'idle', 'up'] as Pose[])[
        (i + Math.floor(t / (0.9 + (i % 4) * 0.24))) % 4
      ]
    })
  }
  if (w.rules.includes('dog')) {
    const dog = w.byId('dog')
    dog.x = (w.X - 2.1) * Math.sin(t * 0.88)
    dog.z = 2.15 + 0.64 * Math.sin(t * 1.76)
    if (w.order?.memory?.landmark === 'dog')
      follow(w, others[2], dog, 4.8, 0.95)
  }
  if (night === 2 || w.rules.includes('friends')) {
    history.push({ x: me.x, z: me.z })
    if (w.order && history.length > 30)
      follow(w, others[0], history[history.length - 31], 4.1, 0.88)
    if (history.length > 66) follow(w, others[1], history.shift()!, 3.65, 1)
  }
  if (night === 2 || w.rules.includes('rahul')) {
    const close = w.props.find((l) => gap(me, l) < 1.8)
    if (close && w.bait !== close) {
      w.bait = close
      w.reaction = t + (w.order ? 0.48 : 1.4)
    }
    if (t >= w.reaction) w.claim = w.bait
    if (w.claim) follow(w, others[2], w.claim, 3.4, 0.55)
  }
  // Give the rival right of way through the two followers. Keep their
  // roles and copy delays stable by sorting collision priority separately.
  const priority =
    w.order && (w.claim || w.order.memory?.landmark || w.order.memory?.side)
      ? [others[2], others[0], others[1], ...others.slice(3)]
      : others
  priority.forEach((p, i) => {
    const c = p.changes[0]
    if (c && t >= c.at && (c.pose !== 'idle' || t >= p.until)) {
      p.pose = c.pose
      p.changes.shift()
      if ((night === 1 || w.rules.includes('copy')) && p.pose !== 'idle')
        p.until = t + 2.4
    }
    for (const other of [me, ...priority.slice(0, i)]) {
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
