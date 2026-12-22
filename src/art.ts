import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Pose } from './game'
export const ink = 0x191629,
  shoe = 0x292741,
  cream = 0xffefc6,
  gold = 0xffb21d,
  red = 0xf64028,
  blue = 0x29628a,
  metal = 0xa4c3cf
export type Node = T.Object3D
export function group(p: Node, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  p.add(g)
  return g
}
const shapes = [
  new T.BoxGeometry(),
  new RoundedBoxGeometry(1, 1, 1, 2, 0.18),
  new T.SphereGeometry(0.5, 16, 12),
  new T.CylinderGeometry(0.5, 0.5, 1, 20),
  new T.TorusGeometry(0.41, 0.09, 8, 24),
  new T.SphereGeometry(0.5, 12, 8),
  new T.ConeGeometry(0.5, 1, 12),
]
const lit = new T.MeshStandardMaterial({ roughness: 0.79 }),
  flat = new T.MeshBasicMaterial(),
  shade = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })
export function shape(
  p: Node,
  k: number,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
  style = 0,
) {
  const n = group(p, x, y, z)
  n.scale.set(a, b, d)
  n.userData = { k, style, color: new T.Color(c) }
  return n
}
type Args = [
  p: Node,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b?: number,
  d?: number,
]
export const box = (...a: Args) => shape(a[0], 0, ...tail(a))
function tail([, c, x, y, z, a, b, d]: Args) {
  return [c, x, y, z, a, b, d] as const
}
export const round = (...a: Args) => shape(a[0], 1, ...tail(a))
export const ball = (...a: Args) => shape(a[0], 2, ...tail(a))
export const cyl = (...a: Args) => shape(a[0], 3, ...tail(a))
export const ring = (...a: Args) => shape(a[0], 4, ...tail(a))
export const glow = (
  p: Node,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
) => shape(p, 2, c, x, y, z, a, b, d, 1)
export function shadow(p: Node, x: number, z: number, a: number, b: number) {
  for (let i = 0; i < 3; i++)
    shape(
      p,
      3,
      0x080c24,
      x,
      0.008 + i * 0.003,
      z,
      a * (1 - i * 0.19),
      0.004,
      b * (1 - i * 0.19),
      2,
    )
}
// Batch articulated meshes by shape. The rig is a separate transform hierarchy.
export function batch(scene: T.Scene, root: Node) {
  const sets = new Map<number, Node[]>()
  root.traverse((o) => {
    if (o.userData.k == null) return
    const id = o.userData.k + o.userData.style * 10
    if (!sets.has(id)) sets.set(id, [])
    sets.get(id)!.push(o)
  })
  const batches = Array.from(sets, ([id, parts]) => {
    const mesh = new T.InstancedMesh(
      shapes[id % 10],
      [lit, flat, shade][Math.floor(id / 10)],
      parts.length,
    )
    mesh.frustumCulled = false
    scene.add(mesh)
    parts.forEach((p, i) => mesh.setColorAt(i, p.userData.color))
    return { parts, mesh }
  })
  function update() {
    root.updateMatrixWorld()
    for (const { parts, mesh } of batches) {
      parts.forEach((p, i) => mesh.setMatrixAt(i, p.matrixWorld))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  update()
  return {
    update,
    dispose() {
      for (const { mesh } of batches) {
        scene.remove(mesh)
        mesh.dispose()
      }
    },
  }
}
const skins = [0xbb6034, 0xf19859, 0x974825, 0xd87b41, 0xffac67],
  hairs = [0x211327, 0x2b1920, 0x130f1b, 0x36212e]
export function person(
  parent: Node,
  id: number,
  shirt = 0x161726,
  rider = false,
) {
  const skin = skins[id % 5],
    hair = hairs[id % 4],
    pants = [0x424671, 0x325483, 0x343458, 0x54394c][id % 4]
  const root = group(parent),
    hip = group(root, 0, 0.46),
    body = group(hip),
    head = group(body, 0, 0.82)
  shadow(root, 0, 0.03, 1, 0.59)
  round(body, shirt, 0, 0.235, 0, 0.52 + (id % 3) * 0.026, 0.54, 0.34)
  cyl(body, skin, 0, 0.53, 0, 0.22, 0.16)
  cyl(body, shirt, 0, 0.48, 0, 0.3, 0.075)
  round(head, skin, 0, 0, 0, 0.65, 0.59, 0.58)
  ball(head, skin, 0, -0.07, 0.31, 0.105, 0.103, 0.1)
  if (!rider) round(head, hair, 0, 0.236, -0.035, 0.713, 0.29, 0.64)
  if (!rider) round(head, hair, 0, 0.07, -0.21, 0.69, 0.44, 0.29)
  if (!rider) {
    for (let i = -1; i <= 1; i++)
      ball(
        head,
        hair,
        i * 0.204,
        0.29 + Math.sin(i + id) * 0.044,
        0.106,
        0.36,
        0.26 + (id % 3) * 0.065,
        0.42,
      ).rotation.z = 0.3
    if (id % 3 === 2) ball(head, hair, 0.14, 0.44, -0.14, 0.39)
    if (id % 3 === 0)
      round(head, hair, -0.1, 0.22, 0.26, 0.55, 0.16, 0.15).rotation.z = 0.22
  } else {
    ball(head, red, 0, 0.238, -0.147, 0.958, 0.812, 0.87)
    round(head, red, 0, 0.24, 0.21, 0.96, 0.15, 0.6)
    round(head, ink, 0, 0.168, 0.23, 0.96, 0.059, 0.6)
    round(head, cream, 0, 0.284, 0.386, 0.9, 0.041, 0.22)
    ball(head, 0xff9271, -0.19, 0.526, 0.148, 0.23, 0.069, 0.103).rotation.z =
      0.4
    round(head, ink, 0, -0.135, 0.296, 0.33, 0.07, 0.046)
    for (const i of [-1, 1])
      round(head, ink, i * 0.068, -0.145, 0.325, 0.16, 0.053, 0.04).rotation.z =
        -i * 0.24
    round(body, gold, 0, 0.265, 0.18, 0.035, 0.46, 0.034)
    round(body, cream, 0.14, 0.329, 0.18, 0.112, 0.064, 0.03)
  }
  const limbs = [-1, 1].map((s) => {
    ball(head, skin, s * 0.316, -0.035, 0, 0.132, 0.175, 0.14)
    if (rider) {
      ball(head, red, s * 0.365, 0.005, -0.055, 0.2, 0.49, 0.49)
      ball(head, ink, s * 0.399, -0.02, 0.02, 0.13, 0.23, 0.22)
    }
    ball(head, ink, s * 0.137, 0, 0.29, 0.058, 0.095, 0.037)
    glow(head, 0xfff7ea, s * 0.137 - 0.008, 0.023, 0.31, 0.019)
    round(head, hair, s * 0.14, 0.096, 0.296, 0.12, 0.033, 0.032).rotation.z =
      s * (rider ? -0.24 : Math.sin(id) * 0.13)
    if (id % 4 === 1 && !rider)
      ring(head, ink, s * 0.14, 0.006, 0.31, 0.246, 0.232, 0.108)
    const leg = group(hip, s * 0.127, 0, 0),
      knee = group(leg, 0, -0.19, 0)
    round(leg, pants, 0, -0.088, 0, 0.19, 0.27, 0.2)
    round(knee, pants, 0, -0.08, 0, 0.178, 0.235, 0.17)
    round(knee, shoe, 0, -0.174, 0.043, 0.202, 0.138, 0.283)
    round(knee, cream, 0, -0.214, 0.048, 0.21, 0.062, 0.293)
    const arm = group(body, s * 0.272, 0.398, 0),
      elbow = group(arm, 0, -0.326, 0)
    round(arm, shirt, 0, -0.09, 0, 0.213, 0.27, 0.27)
    cyl(arm, skin, 0, -0.245, 0, 0.142, 0.2)
    ball(elbow, skin, 0, 0, 0, 0.146)
    cyl(elbow, skin, 0, -0.154, 0, 0.14, 0.31)
    const hand = group(elbow, 0, -0.345, 0)
    round(hand, skin, 0, 0, 0, 0.196, 0.232, 0.154)
    ball(hand, skin, -s * 0.094, 0.024, 0.036, 0.083, 0.126, 0.096)
    return { arm, elbow, leg, knee, s, hand }
  })
  if (id % 4 === 1 && !rider) box(head, ink, 0, 0.02, 0.319, 0.08, 0.025, 0.02)
  else if (!rider && id % 4 === 2)
    round(head, hair, 0, -0.205, 0.155, 0.604, 0.2, 0.31)
  round(head, rider ? cream : 0x722f2b, 0, -0.191, 0.302, 0.127, 0.037, 0.021)
  function act(pose: Pose, t: number, walk = 0, lower = 0) {
    const f = t * 5 + id,
      dance = pose === 'dance',
      bounce = Math.sin(f * 0.54)
    hip.position.y =
      0.46 +
      (walk
        ? 0.037 * Math.abs(Math.sin(walk))
        : dance
          ? 0.044 * Math.sin(t * 13)
          : 0.012 * bounce)
    body.rotation.z = dance ? 0.34 + 0.136 * Math.sin(t * 7) : bounce * 0.021
    head.rotation.x = -0.24 + 0.04 * bounce
    head.rotation.y = 0.107 * Math.sin(f * 0.24)
    for (const { arm, elbow, s, leg, knee } of limbs) {
      leg.rotation.x = walk ? s * 0.58 * Math.sin(walk) : 0
      knee.rotation.x = walk ? 0.56 * Math.max(0, -s * Math.cos(walk)) : 0
      arm.rotation.x = walk ? -s * 0.38 * Math.sin(walk) : 0
      const wave = pose === 'wave' && s === 1
      const amount = lower ? Math.min(1, lower / 0.12) : 1
      arm.rotation.z =
        s *
        (0.23 +
          (dance ? 1.27 : pose === 'up' ? 2.17 : wave ? 1.79 : 0) * amount)
      elbow.rotation.z =
        s *
        (wave
          ? (1.04 + 0.37 * Math.sin(f * 2)) * amount
          : pose === 'up'
            ? 0.24
            : dance
              ? 0.14
              : 0)
      elbow.rotation.x = -0.14
    }
  }
  act('idle', 0)
  return { root, body, head, limbs, hip, act }
}
