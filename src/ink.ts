// Vector cels. The origin of a figure is between its soles. All the small
// drawings use the same ink widths so they also work in reaction close-ups.
export type Pen = CanvasRenderingContext2D
export const ink = '#111410',
  cream = '#ffe6ab',
  red = '#ee381a',
  gold = '#ffbc21',
  blue = '#366078'
const paths = new Map<string, Path2D>()
export function brush(c: Pen) {
  function paint(p: Path2D, fill = '', w = 2.3, stroke = ink) {
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (w) {
      c.strokeStyle = stroke
      c.lineWidth = w
      c.stroke(p)
    }
  }
  function path(d: string, fill = '', w = 2.3, stroke = ink) {
    if (!paths.has(d)) paths.set(d, new Path2D(d))
    paint(paths.get(d)!, fill, w, stroke)
  }
  function oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill = ink,
    w = 0,
    stroke = ink,
    angle = 0,
  ) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
    paint(p, fill, w, stroke)
  }
  function line(pts: number[], w = 2, color = ink) {
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function at(x: number, y: number, r = 0, s = 1, h = s) {
    c.save()
    c.translate(x, y)
    c.rotate(r)
    c.scale(s, h)
  }
  return { path, oval, line, at, end: () => c.restore() }
}
export function rays(c: Pen, x: number, y: number, side: number) {
  const { at, end, path } = brush(c)
  at(x, y, -0.2 * side, side, 1)
  path('M0 0L7 -14L11 -12ZM4 3L21 -6L23 -2ZM6 7L17 7L17 10Z', cream, 1.2)
  end()
}
const skin = [
  '#ffae56',
  '#fab367',
  '#d78035',
  '#ffc578',
  '#ec9143',
  '#ffbf68',
  '#dc7630',
  '#f59343',
  '#d0823d',
  '#ffb551',
  '#f39543',
  '#ce7332',
]
const jeans = ['#47738b', '#788788', '#9da093', '#58798a', '#62757c', '#77949a']
// Face, hair and expression are separate so a reaction can change mid-shot.
export function face(
  c: Pen,
  id: number,
  t: number,
  happy: boolean,
  rider = false,
  fatigue = 0,
) {
  const { at, end, oval, path, line } = brush(c)
  const specs = id === 0 || id === 4 || id === 8,
    beard = [2, 6, 11].includes(id),
    bun = id === 5 || id === 9,
    bob = id === 1 || id === 4 || id === 10,
    tan = skin[id],
    blink = t > 0 && (t + id * 0.59) % 3.95 < 0.105
  if (bun) {
    oval(14, -19, 10, 9, ink, 1.3, gold)
    path('M10 -22Q17 -29 20 -21M13 -14Q17 -17 17 -13', '', 1, '#9e6941')
  }
  if (bob) {
    path(
      'M-16 6Q-28 5 -22 -4Q-25 -19 -11 -20Q18 -31 19 -6Q35 7 20 16Q15 25 4 14L-11 16Z',
      ink,
      1.7,
      gold,
    )
    if (id === 4)
      for (let i = 0; i < 7; i++)
        oval(18 + 4 * Math.sin(i), i * 6, 7, 8, ink, 0.6, '#be803d')
  }
  path(
    'M-13 -11Q-20 -11 -17 -1Q-16 4 -12 3Q-8 16 -1 17Q7 17 12 3Q19 5 17 -6Q17 -11 13 -8L11 -16L-11 -18Z',
    tan,
    2,
  )
  path(
    'M-14 -3Q-17 -9 -14 -5M13 -2L15 -6M-11 4L-7 11M-8 8L-5 13M11 3L8 9',
    '',
    1,
  )
  if (beard)
    path(
      'M-14 -7Q-9 6 -4 4Q1 1 6 4Q11 4 13 -6L13 6Q11 19 1 20Q-13 20 -14 4Z',
      ink,
      1,
    )
  if (id === 3 || id === 7 || rider) {
    path(
      'M-10 6L-8 11L-7 9L-4 14L-2 12L0 15L4 12L5 13L10 6Q7 19 -1 18Q-8 17 -10 6',
      ink,
      0.8,
    )
    path('M-7 4Q-2 1 0 4Q2 1 7 4L6 6L0 4L-7 6', ink, 0.5)
  }
  if (!happy && !rider && [0, 1, 4, 5, 8, 9].includes(id))
    path('M-7 5Q-1 9 7 4Q0 16 -7 5', cream, 1.5)
  else if (!happy && rider && fatigue === -1)
    path('M-6 7Q1 10 7 5Q4 14 -6 7', cream, 1)
  else if (happy) {
    path('M-8 2Q-3 6 8 3Q5 14 0 13Q-5 13 -8 2Z', ink, 1.5)
    path('M-7 4Q-2 6 7 4L5 7Q1 8 -5 7Z', cream, 0)
    path('M-3 11Q1 8 4 10Q1 14 -3 11', red, 0)
  } else path('M-5 9Q0 6 5 9', '', 1.7)
  path('M0 -5L-2 1L1 1', '', 1.25)
  for (const s of [-1, 1]) {
    at(s * 6, -4, 0, s, 1)
    if (blink || (happy && [1, 2, 9].includes(id)))
      path('M-3 0Q0 -4 3 0', '', 1.65)
    else {
      const tired =
        (!happy && !rider && [2, 3, 6, 7, 10, 11].includes(id)) ||
        fatigue > 0.45
      oval(0, 0, 3.9, tired ? 2.5 : 4, cream, 1.2)
      oval(-1 + Math.sin(t * 2) * 0.9, -0.4, 1.42, 2.26)
      if (tired) {
        path('M-4 -1Q0 -6 4 -1Z', tan, 0)
        path('M-4 -1L4 -1M-2 4Q1 5 3 3', '', 1.2)
      }
    }
    if (specs) {
      oval(0, 0, 5.6, 5.5, '', 1.9)
      line([5, -1, 8, -3], 1.8)
      line([-5, 0, -6, 0], 1.5)
    }
    at(
      0,
      -6 - (rider ? Math.sin(t * 7 + s) * 1.8 : 0),
      happy ? 0 : s === -1 ? -0.27 : 0.26,
    )
    path('M-4 1Q-1 -3 5 0Q2 -1 -4 2', ink, 1.2)
    end()
    end()
  }
  if (id % 4 === 3 || id === 0 || beard) {
    path(
      'M-14 -5Q-25 -4 -20 -12Q-26 -17 -17 -18Q-21 -25 -11 -23Q-9 -31 -3 -25Q3 -30 7 -24Q17 -27 16 -20Q24 -20 19 -13Q25 -8 15 -5L13 -1L10 -13L4 -14L0 -18Q-5 -10 -12 -11Z',
      ink,
      1.1,
      '#e59a47',
    )
    path(
      'M-17 -15Q-20 -18 -14 -17M-9 -20Q-8 -25 -5 -21M9 -19Q16 -23 13 -17M-12 -8L-9 -14M-6 -10Q-2 -11 1 -19',
      '',
      1.1,
      '#81512c',
    )
  } else {
    path(
      'M-14 -3Q-23 -12 -14 -18L-20 -17Q-15 -24 -7 -21L-13 -25Q-6 -26 3 -21Q15 -23 17 -12L13 -3Q11 -12 5 -15Q-1 -11 -11 -12Z',
      ink,
      1,
      '#ce8644',
    )
    path('M-12 -18Q-5 -21 1 -18M8 -18Q13 -16 13 -13', '', 1, '#a3693a')
  }
}
function limb(c: Pen, pts: number[], thickness: number, color: string) {
  const { line } = brush(c)
  line(pts, thickness + 4, ink)
  line(pts, thickness, color)
}
function hand(c: Pen, color: string, open: boolean) {
  const { path } = brush(c)
  if (open) {
    path(
      'M-4 3L-5 -2Q-13 -9 -10 -10Q-9 -11 -4 -7L-7 -16Q-6 -19 -4 -16L-1 -10L-1 -20Q1 -23 2 -19L2 -10L6 -18Q9 -19 8 -15L5 -8L11 -12Q14 -12 12 -9L5 -2L4 3',
      color,
      1.65,
    )
    path('M-3 -6Q1 -5 1 -2', '', 1)
  } else
    path(
      'M-4 1Q-7 -3 -5 -10Q-3 -11 -3 -5L-1 -13Q1 -15 1 -10L3 -12L4 -9Q8 -10 4 1',
      color,
      1.65,
    )
}
export function parcel(c: Pen) {
  const { path, line } = brush(c)
  path('M-9 22Q-9 -4 0 0Q9 -2 10 23', '', 3)
  path('M-22 13L17 11L24 18L26 57L-22 59Z', '#cc6f28', 2.8)
  path('M-22 13L14 15L17 55L-22 59Z', '#ffc469', 1.9)
  path('M-22 25L14 26L12 42L-21 41Z', red, 0)
  path('M-7 27L-2 27L-3 37L-6 37ZM-5 38L-3 40L-6 40Z', cream, 0.5)
  line([15, 51, 19, 47, 24, 53], 1.2)
}
type Acting = {
  stretch?: boolean
  plate?: boolean
  rider?: boolean
  remove?: number
  fatigue?: number
  run?: boolean
  band?: boolean
  reach?: number
  grip?: number
}
export function student(
  c: Pen,
  id: number,
  p: string,
  t: number,
  walk: number,
  {
    stretch = false,
    plate = false,
    rider = false,
    remove = 0,
    fatigue = 0,
    run = false,
    band = false,
    reach = 0,
    grip = 0,
  }: Acting = {},
) {
  const { path, line, oval, at, end } = brush(c)
  const up = p === 'up',
    wave = p === 'wave',
    dance = p === 'dance',
    happy = up || wave || dance || run || p === 'found'
  const tan = skin[id],
    denim = jeans[id % 6],
    wide = id === 2 || id === 8,
    shirt = rider ? red : band ? gold : ink
  const phase = t * 9 + id * 2,
    beat = Math.sin(phase),
    swing = walk ? Math.sin(walk) : 0
  const lean =
    p === 'found' || rider
      ? 0
      : run
        ? 0.24
        : dance
          ? -0.37 + beat * 0.14
          : stretch
            ? -0.28
            : wave
              ? id % 2
                ? -0.16
                : 0.18
              : ((id % 5) - 2) * 0.065 + Math.sin(t * 2 + id) * 0.041
  const bounce =
    (walk ? Math.abs(swing) * 5 : 0) +
    (dance ? Math.abs(beat) * 10 : Math.sin(t * 3 + id) * 1.2)
  const hip = -83 - bounce + ((id % 3) - 1) * 5
  for (const side of [-1, 1]) {
    const x =
      side * (wide ? 24 : 15) + side * swing * 19 + (dance ? side * 13 : 0)
    const y =
      -8 -
      Math.max(0, -swing * side) * 17 -
      (dance && side === 1 ? 12 + beat * 10 : 0)
    const k =
      x * 0.7 + side * (dance ? 7 : 3) + (dance ? 9 : 0) + swing * 12 * side
    const knee = (hip + y) * 0.5 - 4
    const leg = [side * 8, hip, k, knee, x, y - 4]
    limb(c, leg, wide ? 20 : 16, denim)
    line(
      [
        side * 7,
        hip + 6,
        k - side * 6,
        knee + 1,
        k + side * 2,
        knee - 1,
        x - side * 5,
        y - 4,
      ],
      1.7,
    )
    line(
      [k + side * 7, knee - 8, k - side * 3, knee - 1, k + side * 6, knee + 4],
      1.3,
    )
    line([k + side * 6, knee + 6, x + side * 5, y - 8], 1, '#f5b86c')
    at(x, y, 0, side, 1)
    path('M-8 -2Q-9 5 -8 7L17 7Q19 2 10 -1L4 -6Z', id % 2 ? cream : tan, 2.5)
    path('M-7 3L16 4M5 -4L1 2M9 -2L6 2', '', 1.5)
    path('M-11 -11L10 -13L11 -4L-10 -3Z', denim, 2)
    path('M-10 -4L6 -9L-6 -5L10 -4', ink, 1)
    end()
  }
  at(0, hip, lean)
  const weight = wide ? 1.28 : id === 5 ? 0.87 : id % 3 === 0 ? 0.94 : 1
  at(0, 0, 0, weight, 1)
  path('M-17 7L-21 -16L18 -15L18 8L1 2Z', denim, 2)
  path('M-17 0L-8 -7M16 2L8 -7M1 3L0 -11M-4 -5L-3 0L1 1', '', 1.4)
  path(
    'M-22 -48Q-21 -60 -9 -62L12 -61Q23 -59 22 -44L18 -22L22 -7Q9 -10 -22 -5L-19 -16Z',
    shirt,
    2.6,
  )
  path(
    'M-19 -48Q-16 -23 9 -13M-12 -22Q-6 -16 0 -16M16 -43Q14 -31 5 -27M-18 -12L-10 -14M17 -16L11 -13',
    '',
    1,
    rider ? ink : '#ac723c',
  )
  path('M-8 -69L-9 -58Q-1 -42 9 -58L7 -70Z', tan, 2)
  path('M-11 -57Q1 -37 12 -58', '', 1, '#cd8440')
  if (rider)
    path('M-18 -56L-10 -56L-14 -14L-21 -12ZM17 -56L10 -55L13 -14L20 -12Z', ink)
  end()
  for (const s of [-1, 1]) {
    const lift = up || (wave && s === (id % 2 ? 1 : -1))
    const start = 18 * weight
    const hold =
      (rider && s === 1) || (p === 'found' && s === grip) || (run && s === 1)
    let ax = start + 5,
      ay = -23,
      bx = start + 4,
      by = 2
    if (lift) {
      ax = 41 + 3 * beat
      ay = -79
      bx = (up ? 43 : 52) + 8 * beat
      by = -108 + 3 * beat
    } else if (dance) {
      ax = 45
      ay = -48 + beat * 9
      bx = 70
      by = -58 + beat * 15
    } else if (hold) {
      ax = 27
      ay = -30
      bx = 48
      by = -35
    } else if (wave || stretch || (id % 4 === 0 && !rider)) {
      ax = 37
      ay = -32
      bx = 20
      by = -13
    } else if (walk) {
      bx += s * swing * 17
      by -= Math.abs(swing) * 4
    }
    if (reach && s === -1) {
      ax = 26 + reach * 13
      ay = -23 - reach * 50
      bx = start + 4 + (17 + remove * 13 - start - 4) * reach
      by = 2 - (81 + 43 * remove) * reach
    }
    if (plate && !lift) {
      ax = 28
      ay = -28
      bx = 44
      by = -31
    }
    at(0, 0, 0, s, 1)
    if (lift) line([start, -50, ax, ay, bx, by], 17, cream)
    limb(c, [start, -50, ax, ay, bx, by], wide || lift ? 10 : 8, tan)
    line([ax - 3, ay, ax + 1, ay - 2], 1.1, '#9c491e')
    at(start, -50, Math.atan2(ay + 50, ax - start) - Math.PI / 2)
    path('M-10 1Q-10 -8 -4 -10Q8 -13 10 -3L11 17L-8 18Z', shirt, 2)
    path('M-6 -4L-5 11M-7 15L8 14', '', 1, '#935626')
    end()
    at(
      bx,
      by,
      lift ? beat * 0.32 : dance ? 1.48 : hold ? 0.8 : 2.97,
      lift ? 1.23 : 1,
    )
    hand(c, tan, lift || dance)
    end()
    if (reach && s === -1) oval(bx, by, 6, 7, tan, 1.7)
    if (plate && !lift) {
      oval(bx, by - 7, 17, 4, cream, 1.8)
      line([bx + 1, by - 8, bx + 10, by - 23], 2)
      oval(bx + 11, by - 24, 3, 5, cream, 1.5)
    }
    if (lift && wave) rays(c, bx + 14, by - 14, 1)
    end()
  }
  at(
    0,
    -76,
    run
      ? -0.32
      : wave
        ? -0.24
        : happy
          ? 0.13
          : -lean * 0.6 + Math.sin(t * 2 + id) * 0.08,
    1.11,
  )
  face(c, id, t, happy, rider, fatigue)
  if (rider) {
    at(-remove * 34, -remove * 27, -remove * 0.68)
    path(
      'M-20 2Q-27 -28 -2 -30Q23 -32 22 1L15 3L12 -11Q-5 -17 -14 -8L-14 3Z',
      red,
      2.9,
    )
    path('M-18 -11Q-13 -27 1 -26', '', 2.8, cream)
    path('M-20 -5Q-2 -20 21 -10L20 -6Q2 -15 -20 -1Z', ink, 1.3)
    end()
  }
  if (band) path('M-19 -9Q-26 -30 1 -29Q25 -28 17 -10L0 -15Z', red, 2.5)
  end()
  end()
}
