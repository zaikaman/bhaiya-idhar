import { brush, cream, ink, red, gold, blue, type Pen } from './ink'
export const cover = new Image(),
  gate = new Image()
cover.src = '/cover.webp'
gate.src = '/gate.webp'
export const ready = Promise.all([cover.decode(), gate.decode()])
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function sheet(w: number, h: number) {
  const v = document.createElement('canvas')
  v.width = w
  v.height = h
  const c = v.getContext('2d')!
  c.lineJoin = 'round'
  c.lineCap = 'round'
  return c
}
// The same newsprint stock carries through from the cover into the road.
export function stock() {
  const c = sheet(317, 283),
    r = random(386)
  for (let i = 0; i < 9800; i++) {
    const x = r() * 317,
      y = r() * 283
    c.fillStyle = r() > 0.58 ? '#1b100b' : '#ffebaf'
    c.globalAlpha = r() ** 3 * 0.71
    c.fillRect(x, y, r() * 2 + 0.3, 1.5)
  }
  c.globalAlpha = 0.13
  c.fillStyle = ink
  for (let y = 0; y < 283; y += 4)
    for (let x = y % 8; x < 317; x += 8) c.fillRect(x, y, 1.8, 1.8)
  return c.canvas
}
export function splash(c: Pen, w: number, h: number) {
  const aspect = w / h
  if (aspect >= 1.32) {
    c.drawImage(cover, 0, 0, w, h)
  } else {
    c.fillStyle = '#ffb31b'
    c.fillRect(0, 0, w, h)
    // Recompose the cover into two comic panels on a narrow display.
    const a = Math.min(h * 0.365, w * 0.85),
      b = h * 0.73 - a
    const cw = Math.min(w - 58, a * 1.14),
      l = (w - cw - 54) / 2
    for (let x = 0; x < w; x += 210)
      for (let y = 0; y < h; y += 210)
        c.drawImage(cover, 0, 605, 214, 214, x, y, 210, 210)
    c.drawImage(cover, 0, 0, 616, 584, l, 0, cw, a)
    c.save()
    c.translate(0, a)
    c.rotate(-0.03)
    c.fillStyle = ink
    c.fillRect(-12, -4, w + 40, b + 10)
    c.drawImage(cover, 583, 80, 1089, 849, -6, 0, w + 24, b)
    c.restore()
  }
}
export function road(
  c: Pen,
  W: number,
  H: number,
  u: number,
  base: number,
  tall: boolean,
) {
  const r = random(877),
    { oval, line } = brush(c)
  c.fillStyle = '#f9b961'
  c.fillRect(0, 0, W, H)
  const gw = u * (tall ? 10.6 : 17.2),
    gh = (tall ? 4.65 : 4.36) * u,
    x = (W - gw) * 0.5
  c.fillStyle = '#132632'
  c.fillRect(0, 0, W, base)
  const roof = base - gh * 0.677
  c.drawImage(gate, 0, 210, 2172, 440, x, roof, gw, base - roof)
  const upper = Math.max(gh * 0.325, roof)
  c.drawImage(gate, 0, 0, 2172, 210, x, roof - upper, gw, upper + 0.5)
  // Beyond the main scene extend the tree and kiosk on ultrawide monitors.
  for (const s of [-1, 1]) {
    c.save()
    c.translate(W / 2 + (s * gw) / 2, base)
    c.scale(-s, 1)
    if (x > 0)
      c.drawImage(
        gate,
        s < 0 ? 310 : 1490,
        0,
        280,
        650,
        -x,
        -Math.max(base, gh),
        x,
        Math.max(base, gh),
      )
    c.restore()
  }

  c.fillStyle = '#12110c'
  c.fillRect(0, base - 2, W, 4)
  // A painted lane, broken kerb and slashes of light from the tea shop.
  c.fillStyle = '#d88738'
  c.fillRect(0, base, W, u * 0.23)
  for (let j = 0; j < W; j += u * 0.61) {
    c.fillStyle = j % (u * 1.22) < u * 0.61 ? '#252522' : '#ffb92e'
    c.fillRect(j, base + u * 0.16, u * 0.62, u * 0.1)
    line([j, base + u * 0.16, j + u * 0.08, base], 1)
  }
  c.fillStyle = '#ffd88270'
  c.beginPath()
  c.moveTo(x + gw * 0.83, base)
  c.lineTo(W, base)
  c.lineTo(W, H)
  c.lineTo(W * 0.51, H)
  c.fill()
  for (const s of [-1, 1]) {
    c.fillStyle = '#87332831'
    c.beginPath()
    c.moveTo(W / 2 + s * u * (tall ? 5 : 7), base + 0.3 * u)
    c.lineTo(W / 2 + s * W * 0.5, base)
    c.lineTo(W / 2 + s * W * 0.5, H)
    c.lineTo(W / 2 + s * u * (tall ? 4 : 5), H)
    c.fill()
  }
  for (let i = 0; i < 16; i++) {
    const xx = (W * i) / 16,
      yy = base + u * (tall ? 7.39 : 4.23)
    line([xx, yy, xx + W / 29, yy + r() * 1.6], u * 0.043, '#fff2b791')
  }
  for (let i = 0; i < 440; i++) {
    const xx = r() * W,
      yy = base + r() ** 3 * (H - base),
      a = u * (r() ** 4 * 0.36 + 0.03)
    oval(
      xx,
      yy,
      a,
      r() * u * 0.028,
      r() < 0.4 ? '#fff1a47a' : '#8d3b1842',
      0,
      ink,
      r() * 0.16 - 0.08,
    )
    if (i % 6 === 0)
      line(
        [xx, yy, xx + a, yy + 1, xx + a * 1.3, yy - 1],
        r() * 1.55,
        '#23150db5',
      )
  }
  for (let i = 0; i < 11000; i++) {
    const xx = r() * W,
      yy = base + r() ** 1.7 * (H - base)
    c.fillStyle = r() < 0.75 ? '#68320477' : '#fff2bc96'
    c.fillRect(xx, yy, u * 0.04 * r(), r() * u * 0.022)
  }
  for (let i = 0; i < 8; i++) {
    const xx = r() * W,
      yy = base + r() * (H - base)
    line(
      [
        xx,
        yy,
        xx + u * 0.25,
        yy + 4,
        xx + u * 0.19,
        yy + 7,
        xx + u * 0.75,
        yy + 6,
      ],
      1.35,
      '#63301a6b',
    )
  }
}
export function scooter(c: Pen, light: number, color = gold) {
  const { at, end, path, oval, line } = brush(c)
  for (const x of [-60, 55]) {
    oval(x, -26, 25, 26, ink, 1.8, cream)
    oval(x, -26, 15, 15, '#a59879', 2)
    oval(x, -26, 9, 9, blue, 2)
    oval(x, -26, 4, 4, cream)
    for (let i = 0; i < 8; i++) {
      at(x, -26, (i * Math.PI) / 4)
      line([-2, -22, 1, -19], 1, '#917453')
      end()
    }
  }
  path(
    'M-91 -41Q-90 -63 -75 -67L-24 -73L-15 -53L-7 -36L18 -36Q40 -41 24 -90L40 -93L57 -55L42 -34Q35 -20 24 -20L-22 -21L-34 -38Z',
    color,
    3,
  )
  path(
    'M-92 -48Q-90 -68 -66 -65L-43 -65Q-19 -57 -25 -38L-81 -35Q-95 -34 -92 -48Z',
    color,
    3,
  )
  path('M-80 -70Q-84 -81 -69 -82L-10 -78Q-1 -77 -11 -68L-76 -67Z', ink, 2)
  path(
    'M-77 -77L-17 -74M-83 -54Q-79 -62 -60 -61M30 -85L39 -57M-10 -32L19 -32',
    '',
    3,
    cream,
  )
  path(
    'M-81 -47L-44 -50L-37 -45ZM-23 -27L23 -25L33 -32M35 -55L33 -39L44 -50Z',
    ink,
    1.8,
  )
  path('M38 -51Q71 -59 83 -34L27 -36Z', color, 2.7)
  path('M31 -92Q18 -107 30 -111L49 -110L53 -95Z', color, 2.7)
  oval(49, -102, 8, 11, cream, 2.5)
  line([32, -102, 18, -102, 11, -99], 5)
  line([33, -108, 27, -124, 18, -127], 3)
  oval(18, -126, 9, 6, blue, 2)
  line([16, -123, 21, -128], 2, cream)
  path('M-94 -63L-87 -62L-90 -49L-96 -51Z', red)
  if (light > 0) {
    c.globalAlpha = light
    path('M58 -107L162 -135L162 -63L58 -98Z', '#fff39d6e', 0)
    line([62, -114, 75, -125], 4, cream)
    line([65, -102, 82, -103], 4, cream)
    c.globalAlpha = 1
  }
}
export function post(c: Pen) {
  const { path, oval, line } = brush(c)
  path('M-32 -8L-28 -23L-28 -120L29 -118L29 -24L34 -8Q4 5 -32 -8Z', red, 3)
  path('M-32 -9L-28 -24Q2 -15 29 -24L34 -8L34 -1Q-2 6 -32 -1Z', ink)
  path(
    'M-35 -116Q-34 -126 -25 -128Q-19 -147 0 -146Q22 -146 26 -129Q35 -127 35 -116Q-2 -109 -35 -116Z',
    red,
    3,
  )
  path('M18 -110L28 -111L27 -27L14 -23ZM-20 -92L18 -92L18 -103L-20 -104Z', ink)
  path(
    'M-23 -110L-23 -26M-27 -121L5 -120M-17 -131Q-12 -140 -3 -139',
    '',
    2.5,
    cream,
  )
  line([-28, -86, 28, -86], 5, gold)
  c.fillStyle = cream
  c.font = '700 19px Khand'
  c.textAlign = 'center'
  c.fillText('POST', -2, -62)
  path('M-13 -56L9 -56L9 -42L-13 -42ZM-13 -56L-2 -48L9 -56', cream, 1.5)
  oval(1, -148, 6, 4, ink)
}
export function dog(c: Pen, t: number, food: boolean, look: number) {
  const { path, line, oval, at, end } = brush(c)
  oval(0, -3, 58, 5, ink)
  path(
    'M-27 -11Q-41 -30 -15 -36Q24 -47 43 -24Q58 -4 29 -2L-26 -3L-45 -4Q-42 -11 -27 -11Z',
    '#e78a30',
    2.6,
  )
  path(
    'M40 -18Q38 -29 25 -26Q15 -25 17 -10Q7 -11 4 -5L32 -5M-5 -35L-10 -20L-14 -26L-22 -9L-26 -20',
    cream,
    1.6,
  )
  path('M51 -18Q58 -1 26 -5', '', 4, cream)
  at(-31, food ? -32 : -17, food ? -0.22 : 0.12)
  path('M-13 0Q-13 -15 2 -15Q18 -11 13 1Q8 15 -17 12Q-27 8 -22 5Z', cream, 2.5)
  path('M1 -13Q15 -24 18 2Q12 16 8 6Z', '#ae511c')
  oval(-22, 6, 5, 3)
  if (food) {
    oval(-6, -2, 4, 5, 'white', 1.4)
    oval(-6 + look, -2, 2, 3)
  } else line([-10, 0, -6, 1, -3, -1], 2)
  end()
  if (!food) {
    c.fillStyle = cream
    c.font = 'bold 18px Kalam'
    c.fillText('z', -49, -30 + Math.sin(t * 3) * 3)
  }
}
export function guard(c: Pen, awake: boolean) {
  const { path, oval, line } = brush(c)
  path('M-24 0L-19 -34Q1 -50 21 -33L26 0Z', '#c78a4c')
  oval(0, -48, 15, 17, '#e78838', 2.5)
  path('M-19 -56Q-25 -68 1 -67Q22 -67 19 -56L8 -53L-18 -53Z', '#c38f58')
  path('M-5 -44Q0 -47 7 -43L12 -38L0 -40L-10 -38Z', ink)
  for (const s of [-1, 1]) {
    if (awake) {
      oval(s * 6, -48, 4, 5, cream, 1)
      oval(s * 6, -48, 2, 2)
    } else line([s * 3, -49, s * 6, -48, s * 10, -49], 2)
  }
  path('M-24 -10L-13 -19L20 -10L20 -2L-22 -2Z', '#e79842')
}
