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
// Squared-off soft clay forms with pinched cheeks and tapered shoulders.
// Generate a small set of moulds once. Instances keep the 47-person opening cheap.
function mould(power: number, taper = 0) {
  const geo = new T.SphereGeometry(0.5, 24, 18)
  const pos = geo.attributes.position
  const soft = (x: number) => Math.sign(x) * Math.abs(x * 2) ** power * 0.5
  for (let i = 0; i < pos.count; i++) {
    const y = soft(pos.getY(i)),
      k = 1 + taper * y
    pos.setXYZ(i, soft(pos.getX(i)) * k, y, soft(pos.getZ(i)) * k)
  }
  geo.computeVertexNormals()
  return geo
}
function dome() {
  return new T.LatheGeometry(
    [
      [0.0, 0.495],
      [0.115, 0.488],
      [0.21, 0.464],
      [0.317, 0.408],
      [0.414, 0.318],
      [0.475, 0.202],
      [0.498, 0.085],
      [0.5, 0],
      [0.488, -0.022],
      [0.41, -0.02],
      [0, -0.01],
    ]
      .reverse()
      .map(([x, y]) => new T.Vector2(x, y)),
    40,
  )
}

const shapes = [
  new T.BoxGeometry(),
  new RoundedBoxGeometry(1, 1, 1, 2, 0.18),
  new T.SphereGeometry(0.5, 16, 12),
  new T.CylinderGeometry(0.5, 0.5, 1, 20),
  new T.TorusGeometry(0.41, 0.09, 8, 24),
  new T.SphereGeometry(0.5, 12, 8),
  new T.ConeGeometry(0.5, 1, 12),
  mould(0.62),
  mould(0.78, 0.154),
  dome(),
]
const lacquer = new T.MeshStandardMaterial({ roughness: 0.305 })
const lit = new T.MeshStandardMaterial({ roughness: 0.79 }),
  flat = new T.MeshBasicMaterial(),
  shade = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.215,
    depthWrite: false,
  })
// Subtle clay grain across the silhouettes. Dim the underside and pick up
// the blue light from the street at grazing angles.
for (const material of [lit, lacquer]) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float facing=max(dot(normal,normalize(vViewPosition)),0.);
 float rim=pow(1.-facing,3.5);
 outgoingLight+=rim*(.29+.2*normal.y)*vec3(.17,.38,.76);
 outgoingLight*=.93+.13*stipple;
 outgoingLight+=.006*(stipple-.5);
 #include <opaque_fragment>
 `,
    )
  }
}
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
export function soft(
  p: Node,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
  style = 0,
) {
  return shape(p, 7, c, x, y, z, a, b, d, style)
}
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
      0x04051b,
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
      [lit, flat, shade, lacquer][Math.floor(id / 10)],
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
const skins = [
    0xc67245, 0xf7a561, 0xaa5835, 0xf5944e, 0xe28958, 0xb76139, 0xfab276,
  ],
  hairs = [0x211526, 0x341c25, 0x191122, 0x402128, 0x151221]
export function person(
  parent: Node,
  id: number,
  shirt = 0x101322,
  rider = false,
) {
  const skin = skins[id % skins.length],
    hair = hairs[id % 5],
    pants = [0x393958, 0x30507a, 0x343458, 0x533d55][id % 4]
  const root = group(parent),
    hip = group(root, 0, 0.46),
    body = group(hip),
    head = group(body, 0, 0.825)
  const style = id % 12,
    beard = !rider && [2, 6, 10].includes(style),
    specs = !rider && [1, 5, 8, 11].includes(style)
  const breadth = rider ? 0.615 : 0.49 + ((style * 7) % 5) * 0.023
  shadow(root, 0, 0.05, 1.22, 0.72)
  soft(body, shirt, 0, 0.233, 0, breadth, 0.56, 0.39)
  ball(body, skin, 0, 0.52, 0, 0.26, 0.217, 0.27)
  cyl(body, shirt, 0, 0.458, 0, 0.336, 0.092)
  // A visible turned-under hem and a seam around the neckline.
  soft(
    body,
    rider ? 0x9e2822 : 0x27263a,
    0,
    0.056,
    0,
    breadth * 0.964,
    0.092,
    0.37,
  )
  ball(body, rider ? 0xffc443 : 0x313448, 0, 0.465, 0.025, 0.34, 0.066, 0.321)
  shape(
    head,
    8,
    skin,
    0,
    0.008,
    0,
    rider ? 0.756 : 0.675 + (id % 3) * 0.018,
    0.646,
    0.63,
  )
  const nose = ball(
    head,
    skin,
    0,
    -0.052,
    0.322,
    rider ? 0.139 : 0.105,
    0.099,
    0.115,
  )
  ball(nose, 0xffb58d, -0.045, 0.27, 0.377, 0.31, 0.17, 0.071)
  const mouth = group(head, 0, -0.159, 0.303)
  ball(mouth, 0x611e29, 0, 0, 0, 0.132, 0.055, 0.035)
  ball(mouth, 0xf6766b, 0, -0.009, 0.013, 0.078, 0.024, 0.021)
  if (beard) {
    ball(head, hair, 0, -0.196, 0.077, 0.668, 0.338, 0.486)
    ball(head, skin, 0, -0.12, 0.243, 0.36, 0.192, 0.154)
    mouth.position.z = 0.324
  }
  const helmet = group(head)
  ball(head, hair, 0, 0.18, -0.07, 0.754, 0.45, 0.615)
  ball(head, hair, 0, 0.025, -0.195, 0.702, 0.513, 0.366)
  if (!rider) {
    const fringe = group(head, 0, 0.205, 0.01)
    if ([1, 4, 9].includes(style)) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39
        ball(
          fringe,
          hair,
          0.266 * Math.cos(a),
          0.05 + 0.077 * Math.sin(i * 1.9),
          0.208 * Math.sin(a),
          0.245,
          0.219 + (style === 4 ? 0.12 : 0.02),
          0.221,
        )
      }
      ball(fringe, hair, 0.018, 0.196, 0, 0.514, 0.278, 0.46)
    } else if ([3, 5, 8].includes(style)) {
      ball(fringe, hair, 0, 0.076, -0.099, 0.76, 0.361, 0.663)
      for (const s of [-1, 1])
        ball(
          fringe,
          hair,
          s * 0.265,
          -0.126,
          0.139,
          0.145,
          0.49,
          0.228,
        ).rotation.z = s * 0.34
      ball(
        fringe,
        hair,
        style === 5 ? 0.21 : 0,
        0.256,
        -0.113,
        style === 3 ? 0.38 : 0.32,
        0.31,
        0.335,
      )
      if (style === 8)
        ball(fringe, hair, -0.24, 0.232, -0.11, 0.253, 0.271, 0.245)
    } else if (style !== 6) {
      const side = style % 2 ? -1 : 1
      for (let j = 0; j < 4; j++) {
        const h = ball(
          fringe,
          hair,
          side * (j * 0.116 - 0.179),
          0.078 + 0.071 * Math.sin(j * 0.92),
          0.202 - j * 0.033,
          0.308,
          0.194 + (style % 3) * 0.049,
          0.305,
        )
        h.rotation.z = 0.36 * side
      }
      if (style === 0 || style === 7)
        ball(
          fringe,
          hair,
          -0.088,
          0.203,
          0.043,
          0.49,
          0.278,
          0.391,
        ).rotation.z = -0.32
    }
  } else {
    // Helmet with rolled edge, peak, layered pinstripes, vents and visor studs.
    shape(helmet, 9, red, 0, 0.177, -0.035, 1.024, 1.012, 1.054, 3)
    cyl(helmet, ink, 0, 0.18, -0.035, 1.036, 0.063, 1.07)
    cyl(helmet, cream, 0, 0.263, -0.035, 1.051, 0.032, 1.082)
    cyl(helmet, gold, 0, 0.294, -0.035, 1.042, 0.021, 1.068)
    soft(helmet, red, 0, 0.199, 0.321, 0.977, 0.101, 0.526, 3)
    soft(helmet, 0x411b29, 0, 0.161, 0.331, 0.939, 0.054, 0.527)
    for (const side of [-1, 1]) {
      const pad = ball(
        helmet,
        red,
        side * 0.388,
        0.043,
        -0.104,
        0.22,
        0.49,
        0.522,
      )
      pad.rotation.x = 0.32
      ball(helmet, ink, side * 0.489, 0.02, -0.079, 0.06, 0.245, 0.24)
      ball(helmet, metal, side * 0.513, 0.027, -0.076, 0.044, 0.152, 0.149)
      ball(helmet, gold, side * 0.53, 0.031, -0.078, 0.03, 0.086, 0.08)
      ball(
        helmet,
        0x67211d,
        side * 0.152,
        0.556,
        0.291,
        0.112,
        0.038,
        0.023,
      ).rotation.set(-0.8, side * 0.33, -side * 0.21)
      // Sideburns and a waxed, two-part moustache.
      ball(
        head,
        hair,
        side * 0.342,
        0.058,
        0.102,
        0.104,
        0.223,
        0.237,
      ).rotation.x = 0.293
      const curl = group(head, side * 0.1, -0.125, 0.341)
      ball(curl, 0x271420, 0, 0, 0, 0.237, 0.078, 0.092).rotation.z =
        -side * 0.22
      ball(
        curl,
        0x271420,
        side * 0.103,
        -0.006,
        -0.012,
        0.125,
        0.046,
        0.072,
      ).rotation.z = side * 0.45
      soft(
        body,
        gold,
        side * 0.13,
        0.364,
        0.163,
        0.217,
        0.062,
        0.068,
      ).rotation.z = side * 0.61
    }
    ball(
      helmet,
      0xffdaa4,
      -0.277,
      0.48,
      0.305,
      0.178,
      0.043,
      0.055,
    ).rotation.set(-0.6, -0.54, 0.47)
    ball(helmet, 0xffe4af, -0.172, 0.511, 0.339, 0.044, 0.039, 0.033)
    soft(body, 0x92202a, 0, 0.231, 0.182, 0.042, 0.396, 0.027)
    soft(body, cream, 0.149, 0.249, 0.19, 0.129, 0.072, 0.035).rotation.z =
      0.045
  }
  const eyes = [-1, 1].map((s) => {
    ball(head, skin, s * 0.349, -0.03, 0.005, 0.147, 0.184, 0.135)
    ball(head, 0xbb5132, s * 0.384, -0.031, 0.041, 0.061, 0.103, 0.041)
    const orbit = group(head, s * 0.143, 0.014, 0.295)
    orbit.rotation.y = s * 0.234
    ball(
      orbit,
      0xfff1cf,
      0,
      0,
      0,
      rider ? 0.151 : 0.119,
      rider ? 0.169 : 0.145,
      0.064,
    )
    const pupil = group(orbit, 0, 0, 0.017)
    ball(
      pupil,
      0x301421,
      0,
      0,
      0,
      rider ? 0.096 : 0.085,
      rider ? 0.117 : 0.112,
      0.055,
    )
    ball(pupil, 0x110e1b, 0, 0.007, 0.016, 0.064, 0.088, 0.04)
    glow(pupil, 0xfffcf1, -0.019, 0.032, 0.036, 0.028)
    const brow = ball(
      head,
      hair,
      s * 0.15,
      0.119,
      0.299,
      rider ? 0.176 : 0.151,
      rider ? 0.055 : 0.038,
      0.044,
    )
    brow.rotation.y = s * 0.207
    if (specs)
      ring(
        head,
        style === 5 ? 0x6a2e1f : ink,
        s * 0.143,
        0.014,
        0.338,
        0.274,
        0.251,
        0.077,
      )
    ball(head, skin, s * 0.203, -0.077, 0.258, 0.104, 0.053, 0.039)
    return { s, orbit, brow, pupil }
  })
  if (specs) box(head, ink, 0, 0.025, 0.342, 0.082, 0.024, 0.02)
  if ([2, 9].includes(style) && !rider)
    for (const s of [-1, 1])
      ball(
        head,
        hair,
        s * 0.059,
        -0.109,
        0.331,
        0.141,
        0.046,
        0.056,
      ).rotation.z = -s * 0.22
  const limbs = [-1, 1].map((s) => {
    const leg = group(hip, s * 0.13, 0, 0),
      knee = group(leg, 0, -0.19, 0)
    soft(leg, pants, 0, -0.088, 0, 0.208, 0.273, 0.219)
    soft(knee, pants, 0, -0.072, 0, 0.184, 0.248, 0.178)
    soft(knee, shoe, 0, -0.174, 0.049, 0.222, 0.141, 0.315)
    soft(knee, cream, 0, -0.214, 0.055, 0.221, 0.062, 0.32)
    soft(knee, 0xd6c5a1, 0, -0.15, 0.142, 0.111, 0.022, 0.064)
    const arm = group(body, s * breadth * 0.482, 0.398, 0),
      elbow = group(arm, 0, -0.33, 0)
    soft(arm, shirt, 0, -0.092, 0, 0.219, 0.28, 0.264)
    cyl(arm, rider ? gold : 0x22273a, 0, -0.2, 0, 0.203, 0.035, 0.236)
    ball(arm, skin, 0, -0.256, 0, 0.151, 0.269, 0.168)
    ball(elbow, skin, 0, 0, 0, 0.146)
    ball(elbow, skin, 0, -0.159, 0, 0.153, 0.399, 0.155)
    if (rider) cyl(elbow, 0x452b35, 0, -0.258, 0, 0.151, 0.054)
    const hand = group(elbow, 0, -0.345, 0)
    soft(hand, skin, 0, 0, 0, 0.184, 0.208, 0.159)
    ball(hand, skin, -s * 0.094, 0.022, 0.045, 0.083, 0.126, 0.099)
    for (let j = 0; j < 3; j++)
      ball(hand, skin, 0.058 * (j - 1), -0.08, 0.013, 0.075, 0.102, 0.135)
    return { arm, elbow, leg, knee, s, hand }
  })
  function face(t: number, surprise = 0, tired = 0, look = 0, talk = 0) {
    const blink = Math.max(
      0,
      1 - Math.abs(((t + id * 0.591) % 3.67) - 3.54) * 11,
    )
    for (const { s, orbit, brow, pupil } of eyes) {
      orbit.scale.y = Math.max(
        0.086,
        (1 - blink) * (1 + surprise * 0.22 - tired * 0.82),
      )
      pupil.position.x = 0.027 * look - 0.006 * s
      brow.position.y =
        0.119 +
        0.046 * surprise -
        0.031 * tired +
        (rider ? s * 0.016 * Math.sin(t * 3) : 0)
      brow.rotation.z =
        s *
        ((rider ? -0.21 : 0.18 * Math.sin(id * 1.7)) -
          0.25 * surprise +
          0.31 * tired)
    }
    mouth.scale.y = 0.63 + talk + surprise * 0.67
  }
  function act(pose: Pose, t: number, walk = 0, lower = 0) {
    face(t, pose === 'up' ? 0.5 : 0, 0, Math.sin(t * 1.7 + id))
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
    head.rotation.z = dance
      ? 0.167 * Math.sin(t * 7)
      : 0.039 * Math.sin(id * 1.39)
    body.rotation.z = dance
      ? 0.34 + 0.136 * Math.sin(t * 7)
      : bounce * 0.018 + 0.047 * Math.sin(id * 2.7)
    head.rotation.x = -0.24 + 0.04 * bounce
    head.rotation.y = 0.107 * Math.sin(f * 0.24)
    for (const { arm, elbow, s, leg, knee } of limbs) {
      leg.rotation.x = walk ? s * 0.58 * Math.sin(walk) : 0
      knee.rotation.x = walk ? 0.56 * Math.max(0, -s * Math.cos(walk)) : 0
      arm.rotation.y = elbow.rotation.y = 0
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
  return { root, body, head, limbs, hip, act, face, helmet, eyes }
}
