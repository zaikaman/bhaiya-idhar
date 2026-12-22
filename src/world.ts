import { clamp, parade, shuffle, type World, type Point } from './game'
import type { Subject } from './local'
import {
  brush,
  cream,
  ink,
  gold,
  red,
  blue,
  parcel,
  rays,
  student,
  type Pen,
} from './ink'
import { makeTitle } from './title'
import {
  stock,
  road,
  sheet,
  scooter,
  post,
  dog,
  guard,
  random,
} from './street'

export type State = {
  phase: string
  age: number
  shot?: Shot
  labels: string[]
  misses?: number
  reduced: boolean
}
export type Shot = { people: Subject[]; answer: string; image: string }
const ease = (x: number) => {
  const u = clamp(x, 0, 1)
  return u * u * (3 - 2 * u)
}
// Orthographic stage. The actor's depth controls foot position, scale,
// occlusion and draw order. Inverse projection is used for tap-to-walk.
function frame(w: World, width: number, height: number, photo = false) {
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
    base: project(w.props[2]).y,
  }
}
type Frame = ReturnType<typeof frame>
const band = (w: World) =>
  Array.from({ length: 4 }, (_, i) => ({
    x: parade(w) + (i - 1.5) * 1.01,
    z: w.Z + 0.44,
  })).filter((p) => Math.abs(p.x) < w.X + 1.85)
const texture = stock()
const rand = random(74),
  motes = Array.from({ length: 72 }, () => [rand(), rand(), rand()])
function shadow(c: Pen, x: number, y: number, u: number) {
  const { at, end, path, oval, line } = brush(c)
  at(x, y, 0, u / 100)
  oval(0, 0, 40, 5, ink)
  path(
    'M-24 0L-4 2L-50 22L-40 15L-78 27L-60 19L-94 28Z M14 0L25 2L-40 25L-24 16Z',
    '#271910b5',
    0,
  )
  line([-27, 6, -104, 33], 1.4, '#331b0b88')
  line([-49, 9, -84, 23], 1.2, '#331b0b88')
  end()
}
function background(c: Pen, f: Frame, w: World, t: number, bagX?: number) {
  const food = bagX !== undefined
  const { x, base, u, width, height } = f,
    { at, end, oval, path, line } = brush(c)
  const gw = (w.tall ? 10.6 : 17.2) * u,
    gh = (w.tall ? 4.65 : 4.36) * u
  at(x - 0.355 * gw, base - (16 * u) / 95, 0, u / 95)
  guard(c, food)
  path('M-31 -5L32 -5L34 16L-30 16Z', cream, 2)
  c.font = 'bold 17px Khand'
  c.fillStyle = ink
  c.textAlign = 'center'
  c.fillText('SECURITY', 0, 12)
  if (!food) {
    c.font = 'bold 22px Kalam'
    c.fillStyle = cream
    c.fillText('Z', 19, -70 + Math.sin(3 * t) * 3)
  }
  end()
  at(x + 0.422 * gw, base + u * 0.32, 0, u / 95)
  dog(c, t, food, clamp(((bagX ?? 0) * 2) / w.X, -2, 2))
  end()
  for (let i = 0; i < 5; i++) {
    const a = (t * 0.57 + i * 0.2) % 1
    oval(
      x + gw * 0.408 + Math.sin(a * 8) * u * 0.08,
      base - gh * (0.35 + a * 0.17),
      u * 0.06 * a,
      u * 0.09 * a,
      'rgba(255,245,211,' + (1 - a) * 0.6 + ')',
    )
  }
  for (const [a, b, k] of motes) {
    const xx = (width * (a + 0.01 * t * k)) % width,
      yy = b * height + Math.sin(3 * t + 80 * k) * 4
    oval(xx, yy, k * 1.8 + 0.3, k * 1.7 + 0.3, '#ffedaaab')
    if (k > 0.94 && b < 0.5) line([xx - 2, yy - 1, xx + 2, yy + 1], 1.1)
  }
  const beam = (t % 12) / 3
  if (beam < 1 && t > 0) {
    at((beam * 1.5 - 0.5) * width, base, 0, u / 100)
    path('M-70 72L360 -110L500 -90L-70 120Z', '#ffed9a41', 0)
    end()
  }
}
function crowd(
  c: Pen,
  f: Frame,
  w: World,
  s: State,
  t: number,
  photo: boolean,
) {
  const { project, u, width, height } = f,
    { at, end, oval, path, line } = brush(c)
  const { age, labels, phase, reduced } = s,
    intro = phase === 'intro',
    reveal = phase === 'reveal'
  const chosen = (s.shot?.people || [])
    .filter((a) => labels.includes(a.label))
    .map((a) => a.index)
  const found = reveal && chosen.length === 1,
    success = found && labels[0] === s.shot?.answer
  const cutaway = phase === 'walkoff' || (reveal && !found && age > 0.93)
  const hand = found ? (reduced ? 1 : ease((age - 0.34) / 1.09)) : 0,
    finale = success && w.night === 3 && age > 2.7
  const who = w.people[chosen[0] ?? 0],
    side = who.x < 0 ? -1 : 1
  const target = project(who, 0.92)
  const zoom = found && !reduced ? ease((age - 0.62) / 0.9) : 0
  // The hand-off camera and the reaction inserts never enter the AI picture.
  c.save()
  if (zoom) {
    c.fillStyle = 'rgba(9,18,19,' + zoom * 0.53 + ')'
    c.fillRect(0, 0, width, height)
    const z =
      1 + zoom * (Math.min((height / u) * 0.235, (width / u) * 0.27) - 1)
    c.translate(width / 2, height / 2)
    c.scale(z, z)
    c.translate(
      -width / 2 - zoom * (target.x - width / 2 - side * u * 0.5),
      -height / 2 - zoom * (target.y - height / 2),
    )
  }
  const list: { z: number; draw: () => void }[] = []
  const actor = (p: Point, draw: () => void, k = 1) => {
    const { x, y } = project(p)
    list.push({
      z: p.z,
      draw: () => {
        shadow(c, x, y, u)
        at(x, y, 0, (1 + p.z * 0.018) * u * 0.0116 * k)
        draw()
        end()
      },
    })
  }
  if (intro && age >= 2.8) {
    if (!reduced) {
      const zoom =
        1 +
        2.2 * (1 - ease((age - 2.8) / 0.52)) +
        0.25 * ease((age - 5.43) / 0.37)
      c.translate(width * 0.5, height * 0.5)
      c.scale(zoom, zoom)
      c.translate(-width * 0.5, -height * 0.5)
    }
    const cols = w.tall ? 7 : 12,
      rows = Math.ceil(47 / cols)
    const k = Math.min(width / (cols + 1.1), height / (rows * 1.43 + 3.25))
    for (let i = 0; i < 47; i++) {
      const row = Math.floor(i / cols)
      const xx =
        width * 0.5 +
        k *
          ((i % cols) +
            ((row % 2) - 0.5) * 0.48 +
            Math.sin(i * 41) * 0.09 -
            (cols - 1) / 2 +
            (i === 46 && !reduced ? Math.max(0, 4.3 - age) * 4 : 0))
      const yy =
        height * 0.5 +
        k * (0.94 + Math.sin(i * 39) * 0.07 + 1.4 * (row - (rows - 1) / 2))
      shadow(c, xx, yy, k)
      at(xx, yy, 0, k * 0.0102)
      student(
        c,
        (i * 5 + row * 3) % 12,
        (i * 3 + row) % 7 < 3 || i === 46 ? 'wave' : 'idle',
        t + i * 0.12,
        i === 46 && age < 4.3 ? t * 12 : 0,
      )
      end()
    }
  } else {
    actor(
      w.props[0],
      () => scooter(c, reduced ? 0 : Math.max(0, Math.cos(t * 3)) ** 9),
      0.93,
    )
    actor(w.props[1], () => post(c))
    w.people.forEach((p, i) => {
      if (zoom > 0.69 && chosen[0] !== i) return
      actor(p, () => {
        const mode = found && chosen[0] === i && hand > 0.72 ? 'found' : p.pose
        const stretch =
          p === w.others[0] &&
          p.changes.some((a) => a.pose === 'dance' && a.at > w.time)
        if (reveal && chosen.includes(i)) {
          oval(0, 0, 48, 11, success ? gold : red, 3)
          oval(0, 0, 38, 8, ink)
          rays(c, 29, -160, 1)
          rays(c, -29, -160, -1)
        }
        student(c, i, mode, t, reduced ? 0 : p.walk, {
          stretch,
          plate: p === w.others[4] && mode === 'wave',
          grip: -side,
        })
        if (p.pose === 'dance' && !found) {
          c.fillStyle = ink
          c.font = 'bold 31px serif'
          c.fillText('♫', 40, -134 + Math.sin(7 * t) * 6)
        }
      })
    })
    if (!reduced && found && success && w.night === 3)
      for (const [a, b, k] of motes) {
        const xx = a * width,
          yy = (height * b + t * 90 * k + age * 110) % height
        at(xx, yy, age * 7 + k * 6)
        line([0, -5, 0, 6], 4, k > 0.5 ? red : gold)
        end()
      }
    if (!found)
      band(w).forEach((p, i) =>
        actor(p, () => {
          student(c, i + 2, 'wave', t, t * 11, { band: true })
          at(1, -89, 0.16)
          path('M-34 -14L33 -17L32 14L-34 14Z', red, 2.5)
          for (let j = -31; j < 23; j += 13)
            line([j, -14, j + 6, 13, j + 13, -15], 1.8, cream)
          oval(32, -1, 7, 16, cream, 2)
          end()
        }),
      )
    if (found) {
      const from = w.X + 1.4,
        transfer = ease((age - 1.5) * 2.8),
        leave = reduced ? 0 : ease((age - 1.87) * 1.6)
      const p = {
        x:
          who.x -
          side *
            (1.08 +
              (from + Math.abs(who.x) - 1.08) * (1 - hand) +
              leave * 0.56),
        z: who.z + 0.018,
      }
      actor(p, () => {
        c.scale(side, 1)
        student(c, 7, 'idle', t, hand < 1 && !reduced ? age * 20 : 0, {
          rider: true,
          fatigue: success ? -1 : 0,
        })
        at(
          49 +
            transfer *
              ((1.08 + leave * 0.56) / (0.0116 * (1 + p.z * 0.018)) - 97),
          -121,
          Math.sin(t * 14) * 0.1 * (1 - hand),
          0.94,
        )
        parcel(c)
        end()
      })
    }
    list.sort((a, b) => a.z - b.z).forEach((a) => a.draw())
  }
  c.restore()
  if (photo) return
  if (cutaway || finale || (intro && age < 2.8)) {
    const escape = phase === 'walkoff' && w.left > 0
    const close = intro && age > 1.39
    const remove =
      labels.length === 12 ? (reduced ? 1 : ease((age - 1.14) / 1.15)) : 0
    const k = Math.min(height / 204, width / 169)
    const off = escape && !reduced ? ease(age / 1.84) : 0
    const px = width * (0.5 + (escape ? off * 1.04 - 0.33 : 0))
    c.fillStyle = '#ffa517e8'
    c.fillRect(0, 0, width, height)
    at(width / 2, height / 2)
    for (let i = 0; i < 49; i++) {
      const a = (i * 2 * Math.PI) / 49
      at(0, 0, a, Math.hypot(width, height) / 400)
      path('M40 0L400 -12L400 9Z', i % 2 ? '#ffb51c77' : '#25170b55', 0)
      end()
    }
    end()
    at(px, height * 0.51 + 129 * k, 0, k)
    if (intro && !close) {
      at(-54 + (reduced ? 0 : Math.max(0, 1 - age * 1.45) * -181), 19, 0, 1.38)
      scooter(c, 0, red)
      end()
    }
    if (escape || finale) {
      student(c, 2, 'idle', t, escape ? t * 19 : 0, { run: true })
      at(49, -116, 0.1)
      if (finale) {
        line([0, 0, 13, -23], 5, ink)
        line([0, 0, 13, -23], 2.2, cream)
        oval(14, -27, 5, 9, cream, 2, ink, 0.4)
        rays(c, 21, -32, 1)
      } else parcel(c)
      end()
    } else if (close) {
      student(c, 3, 'idle', t, 0)
      rays(c, 30, -158, 1)
    } else {
      const turn = reduced
        ? 0
        : Math.sin((age - 0.93) * 10) * Math.max(0, 1.77 - age)
      c.translate(8 * turn, 0)
      c.rotate(turn * 0.11)
      student(c, 7, 'idle', t, 0, {
        rider: true,
        remove,
        fatigue: (s.misses || 0) / 3,
        reach:
          !intro && labels.length === 12
            ? reduced
              ? 1
              : ease((age - 0.93) / 0.26)
            : 0,
      })
      if (intro) {
        at(42, -131, -0.3)
        path('M-7 -13L8 -13L8 16L-8 16Z', blue)
        oval(2, -8, 2, 2, cream)
        end()
      }

      if (!intro) rays(c, 29, -165, 1)
    }
    end()
  } else if (!reveal && !intro) {
    // Rider's helmet just inside the foreground. Keep the pickup lane clear.
    const k = Math.min(width / 1250, height / 720)
    if (!w.tall && width / height > 1.44) {
      at(0, height, 0, k)
      path('M-10 -72L55 -105L109 -88L161 0H-10Z', red, 4)
      path('M28 -108L84 -115L73 -87L22 -77Z', ink)
      path('M-10 -207Q84 -248 112 -156L96 -142L86 -103Q60 -114 -7 -94Z', red, 5)
      path('M15 -210Q76 -227 99 -173', '', 6, cream)
      path(
        'M0 -129L21 -161L12 -140L42 -163L14 -123L71 -134L21 -109L-2 -106Z',
        ink,
      )
      path('M-4 -50L97 -48L80 1L-6 1M118 -9L154 -84', red, 6)
      oval(156, -87, 32, 18, gold, 6, ink, -0.29)
      line([141, -84, 155, -99], 4, cream)
      line([150, -77, 173, -98], 2, cream)
      end()
    }
  }
}
export function makeWorld(canvas: HTMLCanvasElement, w: World) {
  const c = canvas.getContext('2d', { alpha: false })!
  let f = frame(w, innerWidth, innerHeight),
    title: ReturnType<typeof makeTitle> | undefined,
    back: Pen | undefined,
    last = '',
    scale = 1,
    time = 0,
    reducedMotion = false
  function draw(s: State) {
    const W = canvas.clientWidth,
      H = canvas.clientHeight
    if (!W || !H) return
    const id = [W, H, s.phase === 'title', devicePixelRatio].join('/')
    if (id !== last) {
      scale = Math.min(2, devicePixelRatio, Math.sqrt(2900000 / W / H))
      canvas.width = Math.round(W * scale)
      canvas.height = Math.round(H * scale)
      c.scale(scale, scale)
      c.lineCap = c.lineJoin = 'round'
      f = frame(w, W, H)
      back = undefined
      last = id
      title = s.phase === 'title' ? makeTitle(c, W, H) : undefined
    }
    if (title) return title(s.age, s.reduced)
    if (!back) {
      back = sheet(canvas.width, canvas.height)
      back.scale(scale, scale)
      road(back, W, H, f.u, f.base, w.tall)
    }
    const t = s.reduced ? 0 : s.phase === 'street' && w.started ? w.time : s.age
    time = t
    reducedMotion = s.reduced
    c.drawImage(back.canvas, 0, 0, W, H)
    let bagX: number | undefined
    if (s.phase === 'reveal' && s.labels.length === 1) {
      const target = s.shot?.people.find((p) => p.label === s.labels[0])?.x ?? 0
      const start = (target < 0 ? 1 : -1) * (w.X + 1.4)
      bagX =
        start + (target - start) * (s.reduced ? 1 : ease((s.age - 0.34) / 1.09))
    } else if (s.phase === 'walkoff' && w.left > 0)
      bagX = w.X * (s.reduced ? 0 : ease(s.age / 1.84) * 2 - 1)
    background(c, f, w, t, bagX)
    crowd(c, f, w, s, t, false)
    c.globalAlpha = 0.53
    c.fillStyle = c.createPattern(texture, 'repeat')!
    c.fillRect(0, 0, W, H)
    c.globalAlpha = 1
  }
  function capture(): Shot {
    const W = w.tall ? 948 : 1376,
      H = w.tall ? 1220 : 842
    const pic = frame(w, W, H, true),
      unit = pic.u,
      ctx = sheet(W, H)
    const marks = w.people.map((p) => pic.project(p))
    const party = band(w),
      obstacles = [...party, ...w.props.slice(0, 2)].map((p) => pic.project(p))
    const covered = (p: Point, q: Point) =>
      q.z > p.z && q.z - p.z < 1.66 && Math.abs(p.x - q.x) < 0.54
    const hidden = new Set(
      w.people.filter((p) =>
        [...w.people, ...party, ...w.props.slice(0, 2)].some((q) =>
          covered(p, q),
        ),
      ),
    )
    if (hidden.has(w.me)) throw Error('hidden')
    const labels = shuffle([...'ABCDEFGHIJKL'])
    const people: Subject[] = w.people.flatMap((p, index) =>
      hidden.has(p)
        ? []
        : [{ x: p.x, z: p.z, pose: p.pose, index, label: labels[index] }],
    )
    road(ctx, W, H, unit, pic.base, w.tall)
    background(ctx, pic, w, time)
    crowd(
      ctx,
      pic,
      w,
      { phase: 'street', age: 0, reduced: reducedMotion, labels: [] },
      time,
      true,
    )
    const r = Math.round(unit * 0.199),
      tags: { x: number; y: number }[] = []
    ctx.font = 'bold ' + Math.round(r * 1.43) + 'px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    marks.forEach(({ x, y }, i) => {
      if (hidden.has(w.people[i])) return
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
      if (!tag) throw Error('overlap')
      tags.push(tag)
      const { oval, line } = brush(ctx)
      if (tag.x !== x) {
        line([x, y, tag.x, tag.y], 6, ink)
        line([x, y, tag.x, tag.y], 3, cream)
      }
      oval(tag.x, tag.y, r, r, ink, 2.6, cream)
      ctx.fillStyle = 'white'
      ctx.fillText(labels[i], tag.x, tag.y + 1)
    })
    // Ink the tags at full resolution, then shrink the complete picture once.
    // The composer and the vision provider still receive the same exact JPEG.
    const scale = Math.min(1, 960 / Math.max(W, H))
    const photo = sheet(Math.round(W * scale), Math.round(H * scale))
    photo.imageSmoothingQuality = 'high'
    photo.drawImage(ctx.canvas, 0, 0, photo.canvas.width, photo.canvas.height)
    const image = photo.canvas.toDataURL('image/jpeg', 0.8)
    return { people, answer: labels[w.people.indexOf(w.me)], image }
  }
  return {
    draw,
    project: (p: Point, h = 0) => f.project(p, h),
    ground: (x: number, y: number) => f.ground(x, y),
    capture,
    dispose() {
      back = undefined
    },
  }
}
