import * as T from 'three'
import {
  group,
  shape,
  soft,
  box,
  ball,
  ring,
  cyl,
  round,
  glow,
  shadow,
  person,
  cream,
  gold,
  red,
  blue,
  ink,
  metal,
  type Node,
} from './art'
import type { World } from './game'
const teal = 0x148c85,
  wood = 0x985131,
  brick = 0xb56e56
export function scooter(parent: Node, c: number) {
  const bike = group(parent)
  shadow(bike, 0, 0, 1, 2.34)
  for (const s of [-1, 1]) {
    const wheel = group(bike, 0, 0.318, s * 0.706)
    cyl(wheel, ink, 0, 0, 0, 0.62, 0.19).rotation.z = Math.PI / 2
    cyl(wheel, metal, 0, 0, 0, 0.39, 0.21).rotation.z = Math.PI / 2
    cyl(wheel, 0x465870, 0, 0, 0, 0.24, 0.22).rotation.z = Math.PI / 2
    cyl(bike, metal, s * 0.142, 0.57, 0.638, 0.055, 0.53)
    round(
      bike,
      metal,
      s * 0.433,
      1.373,
      0.533,
      0.036,
      0.344,
      0.036,
    ).rotation.z = -s * 0.45
    ball(bike, ink, s * 0.54, 1.52, 0.53, 0.25, 0.17, 0.095)
    round(bike, ink, s * 0.411, 1.25, 0.52, 0.261, 0.087, 0.105)
    round(bike, cream, s * 0.251, 0.84, 0.693, 0.07, 0.22, 0.05)
    round(bike, 0xff6e12, s * 0.251, 0.86, 0.72, 0.049, 0.14, 0.024)
  }
  round(bike, c, 0, 0.293, -0.075, 0.614, 0.138, 1.41)
  soft(bike, c, 0, 0.563, -0.52, 0.778, 0.46, 1)
  soft(bike, c, 0, 0.675, 0.584, 0.705, 0.857, 0.324).rotation.x = -0.168
  soft(bike, c, 0, 0.632, 0.798, 0.37, 0.192, 0.68)
  round(bike, ink, 0, 0.823, -0.458, 0.695, 0.177, 1.1)
  round(bike, 0x5c2d30, 0, 0.872, -0.458, 0.685, 0.116, 1.075)
  round(bike, metal, 0, 1.082, 0.511, 0.155, 0.294, 0.172)
  soft(bike, c, 0, 1.247, 0.529, 0.74, 0.25, 0.28)
  cyl(bike, metal, 0, 1.256, 0.652, 0.3, 0.124).rotation.x = 1.571
  const lamp = glow(bike, 0xffefad, 0, 1.256, 0.714, 0.252, 0.252, 0.068)
  soft(bike, cream, 0, 0.961, 0.727, 0.276, 0.092, 0.061)
  for (let i = 0; i < 3; i++)
    soft(
      bike,
      0x561c26,
      0,
      0.827 - i * 0.047,
      0.758,
      0.128 + 0.021 * i,
      0.019,
      0.026,
    )
  for (const s of [-1, 1]) {
    soft(bike, gold, s * 0.197, 0.872, 0.714, 0.057, 0.134, 0.038)
    soft(bike, cream, s * 0.188, 0.849, 0.727, 0.04, 0.068, 0.029)
    ball(bike, metal, s * 0.097, 0.968, 0.763, 0.015)
  }
  const collar = group(bike, 0, 1.256, 0.69)
  ring(collar, cream, 0, 0, 0, 0.31, 0.31, 0.248)
  glow(collar, 0xffffd8, 0, 0, 0.067, 0.201, 0.201, 0.027)
  ball(bike, 0xffbf79, -0.044, 0.715, 0.928, 0.131, 0.024, 0.21)

  return { bike, lamp }
}
function texture(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function build(scene: T.Scene, stage: Node, cast: Node, w: World) {
  const { X, Z, tall, props } = w
  let seed = 47
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const painted: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = []
  function plane(
    map: T.Texture,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
  ) {
    const m = new T.Mesh(
      new T.PlaneGeometry(a, b),
      new T.MeshBasicMaterial({ map, transparent: true }),
    )
    m.position.set(x, y, z)
    scene.add(m)
    painted.push(m)
    return m
  }
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    bg = '#15344b',
    fg = '#ffedbb',
  ) {
    const map = texture(768, Math.round((768 * b) / a), (ctx) => {
      const h = ctx.canvas.height
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 768, h)
      ctx.strokeStyle = fg
      ctx.lineWidth = 5
      ctx.strokeRect(11, 11, 746, h - 22)
      ctx.font = h * 0.78 + 'px "Lilita One"'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = fg
      ctx.fillText(text, 384, h * 0.54, 710)
      for (let i = 0; i < 470; i++) {
        ctx.fillStyle = i % 2 ? '#55331e4d' : '#f8db931c'
        ctx.fillRect(rnd() * 768, rnd() * h, 1 + rnd() * 8, 1 + rnd() * 3)
      }
    })
    return plane(map, x, y, z, a, b)
  }
  const halo = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffc54caa')
    g.addColorStop(0.27, '#ff922640')
    g.addColorStop(1, '#ff812500')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  function light(x: number, y: number, z: number, r = 0.15) {
    glow(stage, 0xffeda7, x, y, z, r, r * 1.3, r)
    const p = plane(halo, x, y, z + r * 0.45, r * 7, r * 7)
    p.material.blending = T.AdditiveBlending
    p.material.depthWrite = false
  }
  const map = texture(2048, 1536, (ctx) => {
    ctx.scale(64, 64)
    ctx.translate(16, 12)
    ctx.fillStyle = '#182840'
    ctx.fillRect(-16, -12, 32, 24)
    ctx.fillStyle = '#354763'
    ctx.fillRect(-X - 1, -Z - 0.5, 2 * X + 2, 2 * Z + 1.3)
    for (let i = -15; i <= 15; i++)
      for (let j = -10; j <= 10; j++) {
        ctx.fillStyle = 'rgba(8,24,54,' + rnd() * 0.085 + ')'
        ctx.fillRect(i, j, 1, 1)
      }
    for (let i = 0; i < 15600; i++) {
      ctx.fillStyle = rnd() > 0.5 ? '#fff2bd10' : '#04092318'
      ctx.fillRect(rnd() * 32 - 16, rnd() * 24 - 12, rnd() * 0.07, 0.024)
    }
    for (const [x, z, r, col] of [
      [X - 1, -Z, 5, '#ffb359f5'],
      [-X, -Z, 5, '#fca658c2'],
      [0, -Z, 4, '#80deff55'],
      [-X + 1, Z, 4, '#ffe39568'],
      [X - 2, Z, 5, '#ff865250'],
      [0, 0, 6, '#6fb0dd48'],
    ] as const) {
      const g = ctx.createRadialGradient(x, z, 0, x, z, r)
      g.addColorStop(0, col)
      g.addColorStop(1, '#c3c4df00')
      ctx.fillStyle = g
      ctx.fillRect(x - r, z - r, r * 2, r * 2)
    }
    // Dry brush strokes and tar repairs: baked once into the lane, never
    // regenerated while matching a picture.
    ctx.save()
    ctx.lineCap = 'round'
    for (let i = 0; i < 3300; i++) {
      const x = rnd() * 26 - 13,
        z = rnd() * 22 - 11
      ctx.strokeStyle = i % 2 ? '#ffe4aa0d' : '#12153413'
      ctx.lineWidth = rnd() * 0.047 + 0.01
      ctx.beginPath()
      ctx.moveTo(x, z)
      ctx.lineTo(x + 0.07 + rnd() ** 4 * 0.52, z + rnd() * 0.022)
      ctx.stroke()
    }
    for (let i = 0; i < 10; i++) {
      let x = rnd() * 19 - 9,
        z = rnd() * 14 - 7
      ctx.strokeStyle = '#10163642'
      ctx.lineWidth = 0.017 + rnd() * 0.03
      ctx.beginPath()
      ctx.moveTo(x, z)
      for (let j = 0; j < 9; j++) {
        x += rnd() * 0.25
        z += rnd() * 0.33 - 0.16
        ctx.lineTo(x, z)
      }
      ctx.stroke()
    }
    for (let i = 0; i < 115; i++) {
      const x = (i % 2 ? -1 : 1) * (X - 1.45 + rnd() * 3.2),
        z = rnd() * 17 - 8.5
      ctx.fillStyle = ['#ce7036b3', '#ffd47a9c', '#9ca55596', '#dfa95b99'][
        i % 4
      ]
      ctx.beginPath()
      ctx.ellipse(x, z, 0.027, 0.089, rnd() * 4, 0, 7)
      ctx.fill()
    }
    for (let i = 0; i < 11; i++) {
      const x = rnd() * 17 - 9,
        z = Z + 1.04 + rnd() * 4
      ctx.fillStyle = '#87c9f21d'
      ctx.beginPath()
      ctx.ellipse(x, z, rnd() * 1.6, 0.031, -0.07, 0, 7)
      ctx.fill()
    }
    ctx.restore()
    ctx.strokeStyle = '#ffedc462'
    ctx.lineWidth = 0.046
    ctx.setLineDash([0.74, 0.32])
    ctx.strokeRect(-X - 0.06, -Z - 0.13, 2 * X + 0.12, 2 * Z + 0.26)
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(0, 0, 1.36, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#fff0d5b0'
    ctx.lineWidth = 0.07
    ctx.setLineDash([1.35, 0.83])
    ctx.beginPath()
    ctx.moveTo(-16, Z + 3)
    ctx.lineTo(16, Z + 3)
    ctx.stroke()
  })
  plane(map, 0, 0, 0, 32, 24).rotation.x = -Math.PI / 2
  box(stage, 0x293956, 0, -0.16, 0, 60, 0.3, 48)
  for (let i = -22; i <= 22; i++) {
    box(
      stage,
      i % 2 ? 0xd89230 : ink,
      i * 0.74,
      0.044,
      Z + 0.74,
      0.73,
      0.132,
      0.27,
    )
    box(stage, 0x33455a, i * 0.74, 0.05, -Z - 0.34, 0.729, 0.19, 0.59)
  }
  // Hostel blocks, water tanks, lights and clotheslines
  for (let j = -2; j <= 2; j++) {
    const x = j * 6.4,
      z = -Z - 6.1
    const h = 6.8 + (j % 2) * 1.32
    box(stage, j % 2 ? 0x243752 : 0x344762, x, h / 2, z, 6.36, h, 3)
    box(stage, 0x1b2c42, x, h, z, 6.52, 0.22, 3.14)
    cyl(stage, 0x13293a, x + 1, h + 0.53, z, 1.5, 1.16)
    for (let k = 0; k < 3; k++)
      cyl(stage, 0x293d53, x + 1, h + 0.25 + k * 0.36, z, 1.53, 0.063)
    for (let i = 0; i < 4; i++) {
      const y = 1.12 + i * 1.55
      box(stage, 0x1b3047, x, y - 0.65, z + 1.65, 6.41, 0.096, 0.36)
      for (let a = -2; a <= 2; a++) {
        const u = x + a * 1.24
        box(stage, 0x142539, u, y, z + 1.52, 0.867, 1.06, 0.12)
        if (rnd() > 0.49) {
          box(
            stage,
            0xffbe63,
            u,
            y,
            z + 1.594,
            0.72,
            0.91,
            0.025,
          ).userData.style = 1
          box(stage, 0x302e40, u, y, z + 1.626, 0.039, 0.91, 0.04)
          box(stage, 0x302e40, u, y + 0.18, z + 1.625, 0.72, 0.035, 0.04)
        }
      }
    }
  }
  box(stage, ink, -3.2, 4.72, -Z - 3.15, 5, 0.032, 0.03)
  const trees = group(stage)
  for (const s of [-1, 1]) {
    for (let i = -11; i < 12; i++) {
      box(
        stage,
        i % 2 ? cream : ink,
        s * (X + 0.64),
        0.093,
        i * 0.74,
        0.31,
        0.2,
        0.73,
      )
    }
    for (let i = 0; i < 6; i++) {
      const x = s * (X + 1.8 + rnd()),
        z = 3.6 - i * 2.65
      cyl(trees, 0x462c36, x, 1.51, z, 0.36, 3.3)
      for (let k = 0; k < 10; k++)
        shape(
          trees,
          5,
          [0x145349, 0x126259, 0x194760, 0x28696a][k % 4],
          x + rnd() * 2 - 1,
          2.45 + rnd() * 2,
          z + rnd() * 2 - 1,
          1.9,
          1.87,
          1.88,
        )
      for (let k = 0; k < 7; k++)
        shape(
          trees,
          5,
          0x164b42,
          x + rnd() * 2 - 1,
          0.33,
          z + rnd() * 1.5 - 0.75,
          1,
          0.93,
          1,
        )
    }
  }
  const back = -Z - 0.86,
    g = tall ? 1.47 : 2.31
  for (const s of [-1, 1]) {
    box(stage, 0x607680, s * (g + 4.1), 0.788, back, 7.7, 1.576, 0.32)
    box(stage, 0x99a79f, s * (g + 4.1), 1.61, back, 7.76, 0.15, 0.48)
    round(stage, 0xd59050, s * g, 1.48, back, 0.61, 2.96, 0.62)
    box(stage, brick, s * g, 2.86, back, 0.8, 0.28, 0.84)
    box(stage, brick, s * g, 0.3, back, 0.76, 0.6, 0.78)
    light(s * g, 2.4, back + 0.34, 0.25)
    box(stage, blue, s * g * 0.5, 0.61, back, g - 0.12, 1.22, 0.176)
    for (let i = 0; i < 7; i++)
      box(
        stage,
        0x245774,
        (s * (i + 0.5) * g) / 7,
        1.13,
        back + 0.1,
        0.062,
        2.25,
        0.085,
      )
    box(stage, blue, s * g * 0.5, 2, back + 0.1, g, 0.089, 0.09)
    box(stage, 0x64aabd, s * g * 0.5, 1.089, back + 0.146, g, 0.071, 0.078)
  }
  round(stage, 0xb95639, 0, 2.96, back, g * 2 + 0.95, 0.91, 0.76)
  sign('HOSTEL GATE 3', 0, 2.96, back + 0.395, g * 2 + 0.73, 0.78)
  // Garland of bulbs over the gate
  for (let i = -20; i <= 20; i++) {
    const x = i * 0.5,
      y = 3.34 + Math.pow(x / 6, 2) * 0.69
    box(stage, ink, x, y + 0.15, back + 0.35, 0.52, 0.032, 0.034).rotation.z =
      x * 0.038
    cyl(stage, ink, x, y + 0.072, back + 0.35, 0.034, 0.173)
    light(x, y, back + 0.35, 0.115)
  }

  for (let i = 0; i < 80; i++) {
    const x = rnd() * 21 - 10.5,
      z = -Z - rnd() * 3,
      y = 1.5 + rnd() * 5
    glow(stage, 0xffe784, x, y, z, 0.014 + rnd() * 0.031)
  }
  // Brush-worn paint, chipped plaster and strips of brick around the wicket.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      const x = s * (g + 0.41 + rnd() * 3.7)
      box(
        stage,
        i % 4 === 0 ? 0x957a61 : 0x635960,
        x,
        0.16 + Math.floor(rnd() * 8) * 0.172,
        back + 0.168,
        0.061 + rnd() * 0.27,
        0.022 + rnd() * 0.068,
        0.018,
      )
    }
    for (let i = 0; i < 14; i++)
      box(
        stage,
        0x915139,
        s * g + (rnd() - 0.5) * 0.45,
        0.33 + rnd() * 2.49,
        back + 0.314,
        0.028 + rnd() * 0.114,
        rnd() * 0.084,
        0.014,
      )
    for (let i = 0; i < 11; i++) {
      const x = s * (0.2 + rnd() * (g - 0.51))
      box(
        stage,
        0x6598aa,
        x,
        0.05 + rnd() * 0.948,
        back + 0.094,
        0.021 + rnd() * 0.07,
        rnd() * 0.083,
        0.012,
      )
    }
  }
  for (let i = 0; i < 114; i++) {
    box(
      stage,
      i % 2 ? 0x77605a : 0x2c394a,
      rnd() * 21 - 10,
      0.066 + rnd() * 0.042,
      Z + 0.882,
      0.019 + rnd() * 0.122,
      0.025,
      0.011,
    ).rotation.z = rnd() * 0.2
  }
  // Two pinched corners around every piece of washing.
  const linen = Array.from({ length: 6 }, (_, i) => {
    const x = -5.1 + i * 0.73
    const col = [cream, teal, red, 0x56387c, gold, cream][i]
    const item = group(cast, x, 4.72, -Z - 3.15)
    soft(item, col, 0, -0.315, 0, 0.463, 0.65, 0.074)
    for (const s of [-1, 1]) {
      soft(item, col, s * 0.253, -0.151, 0, 0.206, 0.26, 0.079).rotation.z =
        s * 0.39
      box(item, wood, s * 0.156, 0, 0, 0.03, 0.128, 0.062)
    }
    return item
  })
  const midges = Array.from({ length: 22 }, (_, i) => {
    const m = group(cast)
    ball(m, ink, 0, 0, 0, 0.031, 0.063, 0.024)
    for (const s of [-1, 1])
      ball(m, 0xffcf70, s * 0.022, 0.018, 0, 0.047, 0.012, 0.023)
    return m
  })
  const beam = plane(halo, 0, 0.04, 0, 8, 2.7)
  beam.rotation.x = -Math.PI / 2
  beam.material.depthWrite = false
  beam.material.blending = T.AdditiveBlending
  const passing = new T.PointLight(0xffdb85, 0, 6)
  scene.add(passing)

  const left = -X + 0.38
  sign(
    'LAN NIGHT',
    left + 1.52,
    1.11,
    back + 0.21,
    1.32,
    0.66,
    '#eec06a',
    '#361b37',
  ).rotation.z = 0.14
  sign(
    'NO EXTRAS',
    left + 1.48,
    0.51,
    back + 0.21,
    1.19,
    0.46,
    '#98412c',
  ).rotation.z = -0.08
  const chair = group(stage, left, 0.1, back + 0.62)
  round(chair, red, 0, 0.395, 0, 0.77, 0.084, 0.67)
  round(chair, red, 0, 0.72, -0.27, 0.74, 0.74, 0.115)
  for (const s of [-1, 1])
    for (const f of [-1, 1])
      cyl(chair, red, s * 0.316, 0.203, f * 0.23, 0.067, 0.42)
  const guard = person(cast, 6, 0xbd945a)
  guard.root.position.set(left, 0.16, back + 0.56)
  guard.root.rotation.y = 0.4

  guard.head.rotation.x = 0.025
  soft(guard.head, 0x80623b, 0, 0.356, 0, 0.83, 0.235, 0.745)
  soft(guard.head, 0x492a26, 0, 0.256, 0.269, 0.76, 0.08, 0.384)
  ball(guard.head, gold, 0, 0.334, 0.369, 0.12, 0.125, 0.031)
  for (const l of guard.limbs) {
    l.leg.rotation.x = -1.45
    l.knee.rotation.x = 1.4
  }
  const dog = group(cast, left + 0.58, 0.03, back + 1.0)
  shadow(dog, 0, 0, 1.12, 0.78)
  ball(dog, 0xe09149, 0, 0.17, 0, 0.81, 0.35, 0.51)
  const muzzle = group(dog, -0.262, 0.235, 0.166)
  const dogEyes: T.Group[] = []
  const tail = group(dog, 0.31, 0.162, 0)
  ball(tail, cream, 0.134, 0.077, 0, 0.391, 0.105, 0.123).rotation.z = 0.46
  ball(muzzle, 0xf8b45b, 0, 0, 0, 0.45, 0.4, 0.4)
  for (const s of [-1, 1]) {
    ball(muzzle, wood, s * 0.21, 0.048, 0, 0.13, 0.238, 0.18)
    ball(muzzle, cream, s * 0.091, 0.054, 0.163, 0.093, 0.107, 0.048)
    const pupil = group(muzzle, s * 0.091, 0.056, 0.187)
    ball(pupil, ink, 0, 0, 0, 0.061, 0.082, 0.045)
    glow(pupil, cream, 0, 0.016, 0.024, 0.018)
    dogEyes.push(pupil)
  }
  ball(muzzle, cream, 0, -0.048, 0.189, 0.229, 0.137, 0.114)
  ball(muzzle, ink, 0, -0.012, 0.238, 0.063)
  const parked = scooter(stage, gold)
  parked.bike.position.set(props[0].x, 0, props[0].z)
  parked.bike.rotation.y = 1.31
  light(props[0].x + 0.735, 1.26, props[0].z + 0.2, 0.186)
  const post = group(stage, props[1].x, 0, props[1].z)
  shadow(post, 0, 0, 1.22, 1)
  cyl(post, ink, 0, 0.14, 0, 0.875, 0.28)
  cyl(post, red, 0, 0.794, 0, 0.75, 1.19)
  cyl(post, 0xad2726, 0, 1.37, 0, 0.85, 0.106)
  ball(post, red, 0, 1.411, 0, 0.798, 0.36, 0.795)
  round(post, ink, 0, 1.123, 0.355, 0.41, 0.105, 0.064)
  sign('POST', props[1].x, 0.805, props[1].z + 0.39, 0.484, 0.238, '#b42a18')
  // Tea stall
  const sx = X - 1,
    sz = back - 0.4
  const stall = group(stage, sx, 0, sz)
  shadow(stall, 0, 0, 4, 1.75)
  round(stall, teal, 0, 0.51, 0, 3.25, 1.05, 1.36)
  box(stall, wood, 0, 1.081, 0, 3.43, 0.114, 1.52)
  box(stall, 0x704138, 0, 1.62, -0.69, 3.3, 1.39, 0.134)
  sign('CUTTING  Rs 10', sx, 0.605, sz + 0.69, 1.81, 0.49, '#115450')
  for (const s of [-1, 1]) {
    box(stall, wood, s * 1.527, 1.67, 0.43, 0.092, 1.43, 0.093)
    light(sx + s * 1.33, 2.09, sz + 0.6, 0.208)
    for (let i = 0; i < 3; i++)
      round(
        stall,
        [red, gold, 0x55ac3d][i],
        s * 1.17,
        2.02 - i * 0.271,
        0.724,
        0.258,
        0.28,
        0.093,
      ).rotation.z = s * 0.132
  }
  box(stall, teal, 0, 2.374, 0, 3.72, 0.23, 1.9)
  for (let i = -6; i <= 6; i++)
    round(stall, i % 2 ? cream : red, i * 0.28, 2.231, 0.932, 0.284, 0.31, 0.19)
  sign('ChaiGPT', sx, 2.689, sz + 0.965, 2.88, 0.698, '#10665f', '#ffed8f')
  ball(stall, metal, -0.61, 1.383, 0.31, 0.654, 0.55, 0.593)
  cyl(stall, ink, -0.61, 1.635, 0.31, 0.383, 0.074)
  ring(stall, ink, -0.866, 1.539, 0.31, 0.52, 0.5, 0.24)
  cyl(stall, metal, -0.299, 1.51, 0.35, 0.14, 0.52).rotation.z = -0.95
  for (let i = 0; i < 5; i++)
    cyl(
      stall,
      i % 2 ? cream : brick,
      0.15 + i * 0.187,
      1.253,
      0.54,
      0.16,
      0.241,
    )
  const fan = group(cast, sx + 0.42, 1.61, sz + 0.15)
  for (let i = 0; i < 3; i++) {
    const rotor = group(fan)
    rotor.rotation.z = i * 2.094
    round(rotor, metal, 0.186, 0, 0, 0.346, 0.105, 0.066)
  }
  const steam = Array.from({ length: 4 }, () =>
    shape(cast, 2, cream, sx - 0.11, 1.83, sz + 0.35, 0.047, 0.094, 0.049, 2),
  )
  const point = new T.PointLight(0xffac47, 7, 5)
  point.position.set(sx, 2.03, sz + 1.12)
  scene.add(point)
  const lantern = new T.PointLight(0xffcc72, 8, 5)
  lantern.position.set(left, 2.73, back + 1)
  scene.add(lantern)
  const rider = scooter(cast, red)
  const ravi = person(cast, 3, red, true)
  const phone = group(ravi.limbs[0].hand, 0, -0.12, 0.081)
  round(phone, ink, 0, 0, 0, 0.228, 0.416, 0.064)
  round(phone, 0x24446a, 0, 0, 0.035, 0.193, 0.38, 0.024)
  ball(phone, metal, 0.062, 0.139, 0.052, 0.045)
  const bag = group(cast)
  round(bag, red, 0, 0, 0, 0.65, 0.64, 0.56)
  ring(bag, cream, 0, 0.3, 0, 0.3, 0.32, 0.114)
  for (const s of [-1, 1])
    round(bag, cream, 0, 0, 0.29 * s, 0.34, 0.09, 0.036).rotation.z = s * 0.34
  const band =
    w.night === 3
      ? Array.from({ length: 4 }, (_, i) => {
          const a = person(cast, i + 4, [0xff4074, gold, teal, 0xf75225][i])
          round(a.head, i % 2 ? red : gold, 0, 0.28, 0, 0.83, 0.292, 0.76)
          ball(a.head, cream, 0, 0.524, 0, 0.136, 0.35, 0.117).rotation.z = 0.36
          const drum = group(a.body, 0, 0.04, 0.392)
          if (i % 2) {
            cyl(drum, gold, 0.04, 0.14, 0, 0.103, 0.6).rotation.z = 1.57
            shape(drum, 6, gold, 0.38, 0.14, 0, 0.4, 0.46, 0.4).rotation.z =
              1.57
            ring(drum, cream, 0.61, 0.14, 0, 0.42, 0.42, 0.28).rotation.y = 1.57
            return a
          }
          cyl(drum, wood, 0, 0, 0, 0.46, 0.614).rotation.z = 1.57
          for (let j = -2; j <= 2; j++)
            cyl(drum, cream, j * 0.15, 0, 0, 0.478, 0.04).rotation.z = 1.57
          return a
        })
      : []
  return {
    trees,
    rider,
    ravi,
    bag,
    phone,
    band,
    parked,
    watch(t: number, food: boolean, reduced: boolean) {
      const direction = Math.atan2(
        bag.position.x - left,
        Math.max(1, bag.position.z - back),
      )
      const wake = food ? 1 : 0
      guard.face(t, wake, wake ? 0 : 1, Math.sin(direction))
      guard.head.rotation.x =
        0.32 - wake * 0.72 + (reduced ? 0 : 0.072 * Math.cos(2 * t))
      guard.head.rotation.y = wake * direction * 0.55
      guard.body.rotation.x = 0.092 - 0.21 * wake
      muzzle.rotation.x = -0.22 - 0.12 * wake
      muzzle.rotation.y = direction * 0.61
      muzzle.position.y = 0.229 + 0.133 * wake
      dogEyes.forEach(
        (p, i) =>
          (p.position.x = (i ? 1 : -1) * 0.091 + 0.017 * Math.sin(direction)),
      )
      tail.rotation.y = reduced ? 0 : Math.sin(t * (food ? 20 : 2)) * 0.8
    },
    animate(t: number) {
      fan.rotation.z = t * 2
      linen.forEach((item, i) => {
        item.rotation.x = 0.16 + 0.17 * Math.sin(t * 2.71 + i * 0.7)
        item.rotation.z = 0.035 * Math.sin(t * 2.2 + i)
      })
      midges.forEach((item, i) => {
        const a = t * (2.5 + i * 0.08) + i * 3.54
        item.position.set(
          (i % 2 ? g : -g) + 0.32 * Math.cos(a),
          2.32 + 0.29 * Math.sin(a * 1.27),
          back + 0.56 + 0.19 * Math.sin(a),
        )
        item.rotation.z = a
      })
      const sweep = t % 12
      passing.position.set(sweep * 6 - 12, 1.25, Z + 1)
      beam.position.set(passing.position.x + 1, 0.038, Z + 0.046)
      beam.material.opacity = sweep < 4 ? Math.sin(sweep * 0.785) * 0.87 : 0
      passing.intensity = beam.material.opacity * 8

      steam.forEach((v, i) => {
        const f = (t + i * 0.25) % 1
        v.position.y = 1.693 + f * 0.63
        v.position.z = sz + 0.81
        v.scale.set(0.04 + 0.09 * f, 0.08 + 0.068 * f, 0.058)
        v.position.x = sx - 0.086 + Math.sin(f * 9) * 0.048
      })
    },
    dispose() {
      for (const p of painted) {
        p.geometry.dispose()
        p.material.map?.dispose()
        p.material.dispose()
      }
    },
  }
}
