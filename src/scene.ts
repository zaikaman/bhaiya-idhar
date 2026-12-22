import { parade, shuffle, type World, type Point, type Student } from './game'
import type { Subject } from './local'

// Orthographic stage. The actor's depth controls foot position, scale,
// occlusion and draw order. Inverse projection is used for tap-to-walk.
export function frame(w: World, width: number, height: number, photo = false) {
  const u = Math.min(
    width / (w.tall ? 10.6 : 16.6),
    height / (w.tall ? (photo ? 13 : 14.8) : photo ? 10.1 : 11.25),
  )
  const x = width * 0.5,
    y = height * 0.5 + u * (w.tall ? 0.38 : 0.81)
  const depth = w.tall ? 0.72 : 0.74
  const project = (p: Point, h = 0) => ({
    x: x + u * p.x,
    y: y + u * (p.z * depth - h),
  })
  const ground = (a: number, b: number) => ({
    x: (a - x) / u,
    z: (b - y) / (u * depth),
  })
  return {
    width,
    height,
    x,
    y,
    u,
    project,
    ground,
    base: project(w.byId('gate')).y,
  }
}
export type Frame = ReturnType<typeof frame>
export const band = (w: World) =>
  Array.from({ length: 4 }, (_, i) => ({
    x: parade(w) + (i - 1.5) * 1.01,
    z: w.Z + 0.44,
  })).filter((p) => Math.abs(p.x) < w.X + 1.85)

export function auto(w: World) {
  const progress = w.time % 7
  return w.rules.includes('auto') && progress < 3.2
    ? { x: (progress / 1.6 - 1) * (w.X + 3), z: 1.95 }
    : null
}

// The renderer uses these same pools, projected from the centre of a torso.
export function lights(w: World) {
  return [
    { x: 0, z: 0, rx: w.tall ? 1.88 : 2.35, rz: 2.9 },
    { x: w.X - 0.7, z: 1, rx: w.tall ? 1.72 : 2.25, rz: w.Z + 2.1 },
    { x: 0.7 - w.X, z: 1, rx: w.tall ? 1.72 : 2.25, rz: w.Z + 2.1 },
  ]
}
export function obstruction(w: World, p: Student) {
  if (
    w.rules.includes('power') &&
    !lights(w).some(
      // Require the centre of the shirt and face inside the same light.
      (l) =>
        ((Math.abs(l.x - p.x) + 0.14) / l.rx) ** 2 +
          (Math.max(Math.abs(l.z - p.z), Math.abs(l.z - p.z + 0.99)) / l.rz) **
            2 <
        1,
    )
  )
    return 'dark'
  const vehicle = auto(w)
  if (
    vehicle &&
    Math.abs(vehicle.x - p.x) < 2.05 &&
    p.z < vehicle.z &&
    p.z > vehicle.z - 3.4
  )
    return 'auto'
  if (
    [...w.umbrellas].some(
      (q) => q.z > p.z && q.z - p.z < 2.12 && Math.abs(q.x - p.x) < 1.06,
    )
  )
    return 'umbrella'
  if (w.rules.includes('closed')) {
    const b = w.byId('barrier')
    if (Math.abs(p.x - b.x) < b.w && b.z > p.z && b.z - p.z < b.w * 0.87)
      return 'barricade'
  }
  const covered = (q: Point) =>
    q.z > p.z && q.z - p.z < 1.66 && Math.abs(p.x - q.x) < 0.54
  if (
    w.people.some(covered) ||
    band(w).some(covered) ||
    covered(w.byId('scooter')) ||
    covered(w.byId('postbox'))
  )
    return 'crowd'
  return ''
}
export const retake: Record<string, string> = {
  dark: 'Step into the light.',
  auto: 'Let the auto pass.',
  umbrella: 'Step clear of that umbrella.',
  barricade: 'Step out from behind the barricade.',
  crowd: 'Step out from behind the crowd.',
  overlap: 'Two people overlap. Move a step.',
}

// Plan every tag before drawing or spending a clue. The generator can test
// a real walk and the exact same photograph geometry without a DOM.
export function snapshot(w: World, rng = Math.random) {
  const W = w.tall ? 948 : 1376,
    H = w.tall ? 1220 : 842
  const pic = frame(w, W, H, true),
    unit = pic.u
  const marks = w.people.map((p) => pic.project(p))
  const obstacles = [...band(w), w.byId('scooter'), w.byId('postbox')].map(
    (p) => pic.project(p),
  )
  const labels = shuffle([...'ABCDEFGHIJKL'], rng)
  const r = Math.round(unit * 0.199)
  const tags: { x: number; y: number; index: number }[] = []
  const people: Subject[] = []
  for (const [i, p] of w.people.entries()) {
    const blocked = obstruction(w, p)
    if (blocked) {
      if (p === w.me) throw Error(blocked)
      continue
    }
    const { x, y } = marks[i]
    const tag = [0, -0.36, 0.36, -0.62, 0.62, -0.85, 0.85]
      .map((d) => ({ x: x + d * unit, y: y + r * 1.22 }))
      .find(
        (a) =>
          a.x > r &&
          a.x < W - r &&
          tags.every((b) => Math.hypot(a.x - b.x, a.y - b.y) > r * 2.12) &&
          [...marks, ...obstacles].every(
            (b, j) =>
              j === i ||
              Math.abs(b.x - a.x) > unit * 0.5 ||
              a.y > b.y + r ||
              a.y < b.y - unit * 2.28,
          ),
      )
    if (!tag) {
      if (p === w.me || !w.order) throw Error('overlap')
      continue
    }

    tags.push({ ...tag, index: i })
    people.push({ x: p.x, z: p.z, pose: p.pose, index: i, label: labels[i] })
  }
  const props = w.props.map((l) => ({ ...l }))
  return {
    pic,
    marks,
    tags,
    labels,
    r,
    people,
    props,
    answer: labels[w.people.indexOf(w.me)],
  }
}
export type Scene = Pick<
  ReturnType<typeof snapshot>,
  'people' | 'props' | 'answer'
>
