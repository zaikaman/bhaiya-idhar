import { brush, ink, red, type Pen } from './ink'
import { cover, sheet, stock } from './street'

// All animation coordinates use the same 1536 × 730 drawing, including
// when the crowd is cropped into the lower panel on a phone.
const W = 1536,
  H = 730
const paper = '#fff1c9',
  skin = '#ffb54d'
function ease(t: number, a: number, b: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
function pulse(t: number, start: number, end: number, ramp = 0.16) {
  return ease(t, start, start + ramp) * ease(t, end, end - ramp)
}

// Replace just the areas behind the moving figures with nearby printed
// texture. Keep the untouched cover for the reduced-motion setting.
function backdrop() {
  const p = sheet(cover.width, cover.height)
  p.drawImage(cover, 0, 0)
  const sx = cover.width / W,
    sy = cover.height / H
  p.scale(sx, sy)
  function patch(outline: string, x: number, y: number, w: number, h: number) {
    const texture = sheet(Math.round(w * sx), Math.round(h * sy))
    texture.drawImage(cover, -x * sx, -y * sy)
    p.fillStyle = p.createPattern(texture.canvas, 'repeat')!
    p.fill(new Path2D(outline))
  }
  patch(
    'M773 175L800 157L841 165L842 191L825 208L830 260L793 277L796 221L802 201L771 194Z',
    903,
    191,
    38,
    37,
  )
  patch(
    'M1046 272L1047 264L1076 220L1076 195L1116 192L1122 223L1091 230L1066 274Z',
    903,
    191,
    38,
    37,
  )
  patch(
    'M1436 299L1436 292Q1410 286 1428 271L1440 268L1440 257L1462 256L1469 251L1468 238L1487 231L1488 239L1480 245L1480 256L1467 271L1457 272L1444 285L1452 299Z',
    1417,
    252,
    20,
    16,
  )
  return p.canvas
}

const palm = new Path2D(
  'M-6 4 Q-10 -2 -16 -3 L-33 -7 Q-39 -11 -33 -13 L-14 -10 L-30 -19 Q-34 -25 -27 -25 L-10 -16 L-22 -30 Q-23 -36 -17 -34 L-4 -21 L-11 -38 Q-10 -44 -4 -40 L6 -19 Q10 -13 15 -19 Q24 -28 29 -24 Q32 -21 26 -18 L17 -6 Q12 0 6 3',
)
function wave(c: Pen, grain: CanvasPattern, girl: boolean, swing: number) {
  const angle = (girl ? 0.49 : 0.025) + swing
  const length = girl ? 59 : 72
  const x = (girl ? 1057 : 811) + Math.sin(angle) * length
  const y = (girl ? 271 : 268) - Math.cos(angle) * length
  const wrist = new DOMMatrix()
    .translate(x, y)
    .rotate(((angle + swing * (girl ? 0.5 : 0.25)) * 180) / Math.PI)
  if (girl) wrist.scaleSelf(-0.79, 0.79)
  // Continue the hand path down both sides of the arm. Only the outer
  // contour gets ink, even when the forearm turns sharply at the elbow.
  const arm = new Path2D()
  arm.addPath(palm, wrist)
  if (girl) {
    arm.lineTo(1051, 263)
    arm.quadraticCurveTo(1046, 269, 1051, 309)
    arm.lineTo(1064, 297)
    arm.quadraticCurveTo(1058, 288, 1066, 286)
    arm.quadraticCurveTo(1064, 275, 1067, 270)
  } else {
    // His elbow is inside the sleeve. Keep the taper aligned to the
    // moving wrist instead of bending around a fixed point halfway up.
    const left = wrist.transformPoint({ x: -6, y: 4 })
    const right = wrist.transformPoint({ x: 6, y: 3 })
    arm.quadraticCurveTo((right.x + 827) / 2 + 5, (right.y + 260) / 2, 827, 260)
    arm.lineTo(796, 276)
    arm.quadraticCurveTo(
      (left.x + 796) / 2 - 5,
      (left.y + 276) / 2,
      left.x,
      left.y,
    )
  }
  arm.closePath()
  c.fillStyle = skin
  c.fill(arm)
  c.fillStyle = grain
  c.fill(arm)
  c.strokeStyle = ink
  c.lineWidth = girl ? 2.6 : 3.2
  c.stroke(arm)
  c.save()
  c.transform(wrist.a, wrist.b, wrist.c, wrist.d, x, y)
  const { path } = brush(c)
  path(
    'M-9 -14 Q2 -14 4 -5 Q0 -11 -9 -14 M-2 -3 Q-3 -10 10 -11 Q2 -10 -2 -3',
    ink,
    0,
  )
  if (Math.abs(swing) > 0.24) {
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      path(
        'M35 -37 Q47 -26 41 -8 Q43 -23 32 -34Z M44 -39 Q53 -30 50 -20 Q49 -30 42 -37Z',
        paper,
        1.3,
      )
      c.restore()
    }
  }
  c.restore()
}

function atmosphere(c: Pen, age: number, grain: CanvasPattern) {
  const { path, at, end } = brush(c)
  // Follow the perspective of each frame all the way to its outer edge.
  const night = age % 13
  c.save()
  function lightsOut(frame: string, panes: string, dim: number) {
    if (!dim) return
    c.globalAlpha = dim
    path(frame, '#0b2030', 2.5, ink)
    c.globalAlpha = dim * 0.32
    c.fillStyle = grain
    c.fill(new Path2D(frame))
    c.globalAlpha = dim
    path(panes, '', 1.6, '#07151d')
  }
  lightsOut(
    'M935 35L991 30V67L935 72Z',
    'M939 35V71M965 33V69M935 49L991 43',
    pulse(night, 1, 3.3) + 0.45 * pulse(night, 3.46, 3.8),
  )
  lightsOut(
    'M1266 90L1316 91V137H1266Z',
    'M1280 90V137M1266 105H1316',
    0.58 * pulse(night, 5, 5.5) + pulse(night, 5.68, 8.5),
  )
  lightsOut(
    'M1073 98L1149 94V138H1073Z',
    'M1080 98V138M1102 96V138M1073 117L1149 106',
    pulse(night, 9.1, 10.3) + 0.36 * pulse(night, 10.4, 10.8),
  )
  c.restore()

  // Three overlapping curls lift away from the chai pot.
  for (let i = 0; i < 3; i++) {
    const u = (age / 2.9 + i / 3) % 1
    at(
      1444 + u * 27 + Math.sin(age * 3 + u * 7) * 7,
      298 - u * 56,
      0.4 * Math.sin(age * 2 + i),
      0.55 + u * 0.7,
    )
    c.globalAlpha = 0.87 * pulse(u, 0, 1, 0.28)
    path(
      'M0 0 C14 -15 -18 -13 -2 -26 Q4 -30 4 -39 C1 -30 -15 -33 -14 -19 C-13 -9 5 -11 -5 0Z',
      paper,
      0,
    )
    end()
  }

  // One sleepy double flick, with the ear rooted behind the eye.
  const nap = age % 9.5
  const twitch =
    pulse(nap, 4.85, 5.24, 0.15) + 0.62 * pulse(nap, 5.27, 5.6, 0.13)
  if (twitch > 0) {
    const cheek = new Path2D(
      'M1297 500Q1313 501 1314 517L1306 520Q1303 511 1297 509Z',
    )
    c.fillStyle = '#f9ac40'
    c.fill(cheek)
    c.fillStyle = grain
    c.fill(cheek)
    path('M1300 514Q1303 519 1306 520', '', 1.6)
    at(1300, 501, -twitch * 1.08)
    const ear = new Path2D('M0 0Q11 3 10 16Q9 22 2 10')
    c.fillStyle = skin
    c.fill(ear)
    c.fillStyle = grain
    c.fill(ear)
    c.strokeStyle = ink
    c.lineWidth = 2.4
    c.stroke(ear)
    path('M2 10Q7 16 10 14Q9 22 2 10', '#a1521c', 0)
    end()
  }
}

// The lamp sits on the far side of the scooter's central red cowl.
// Trace the foreground silhouette so the beam passes behind the mirror.
const streetBehindRavi = new Path2D(
  'M0 0H1536V364Q1401 318 1335 432L1357 454L1363 509L1380 532Q1310 536 1269 617' +
    'Q1227 605 1192 619L1173 613Q1179 599 1188 588' +
    'C1274 607 1288 525 1200 520C1134 514 1129 569 1175 585' +
    'Q1164 600 1159 610Q1094 599 1056 659L0 659Z',
)

// Move the headlight and Ravi's gaze together until he loses the trail.
function search(c: Pen, shade: Pen, t: number) {
  const aim =
    986 -
    196 * ease(t, 0.04, 0.72) +
    305 * ease(t, 1.02, 1.66) -
    446 * ease(t, 2.1, 2.67) +
    630 * ease(t, 2.77, 3.36) -
    302 * ease(t, 3.52, 4.04) +
    9 * ease(t, 5.12, 5.86)
  const light = pulse(t, 0, 5.8, 0.32)
  if (light > 0) {
    // The shadow has only soft edges so render it at quarter size.
    shade.clearRect(0, 0, W, H)
    shade.save()
    shade.translate(1020, 303)
    shade.scale(1.52, 1)
    const fade = shade.createRadialGradient(0, 0, 211, 0, 0, 390)
    fade.addColorStop(0, '#656e86')
    fade.addColorStop(1, '#656e8600')
    shade.fillStyle = fade
    shade.fillRect(-400, -400, 800, 800)
    shade.restore()
    shade.save()
    shade.globalCompositeOperation = 'destination-out'
    const cut = shade.createRadialGradient(aim, 320, 87, aim, 320, 224)
    cut.addColorStop(0, '#000')
    cut.addColorStop(1, '#0000')
    shade.fillStyle = cut
    shade.fillRect(aim - 225, 95, 450, 450)
    shade.restore()
    c.save()
    c.globalAlpha = light * 0.64
    c.globalCompositeOperation = 'multiply'
    c.drawImage(shade.canvas, 0, 0, W, H)
    c.clip(streetBehindRavi)
    c.globalCompositeOperation = 'screen'
    c.globalAlpha = light * 0.73
    const lampX = 1242,
      lampY = 631
    const reach = Math.hypot(lampX - aim, lampY - 347)
    const beam = c.createLinearGradient(
      aim + ((aim - lampX) * 135) / reach,
      347 + ((347 - lampY) * 135) / reach,
      lampX,
      lampY,
    )
    beam.addColorStop(0, '#ffcb3300')
    beam.addColorStop(0.23, '#ffcc4836')
    beam.addColorStop(0.88, '#ffda6755')
    beam.addColorStop(1, '#fff2a9bd')
    // Extend the cone through the student's torso at y=347.
    const farX = lampX + (aim - lampX) * 1.5
    c.fillStyle = beam
    c.beginPath()
    c.moveTo(lampX - 24, lampY)
    c.lineTo(farX - 181, 205)
    c.lineTo(farX + 181, 205)
    c.lineTo(lampX + 24, lampY)
    c.fill()
    const spill = c.createRadialGradient(lampX, 618, 0, lampX, 618, 56)
    spill.addColorStop(0, '#fff6b9cc')
    spill.addColorStop(1, '#ffcd4400')
    c.fillStyle = spill
    c.fillRect(lampX - 56, 562, 112, 112)
    const spot = c.createRadialGradient(aim, 339, 5, aim, 339, 185)
    spot.addColorStop(0, '#ffd66252')
    spot.addColorStop(1, '#ffdb5d00')
    c.fillStyle = spot
    c.fillRect(aim - 186, 153, 372, 372)
    c.restore()
  }
  const glance =
    (aim - 1000) * 0.014 + 4 * pulse(t, 4.08, 4.46) - 4 * pulse(t, 4.48, 4.9)
  const blink = pulse(t, 3.88, 4.16, 0.11) + pulse(t, 5.3, 5.61, 0.12)
  const { oval } = brush(c)
  for (const [x, y] of [
    [1193, 560],
    [1217, 563],
  ]) {
    oval(x, y, 10.5, 10, skin)
    oval(x, y, 9.6, Math.max(0.4, 9 * (1 - blink)), paper, 1.8)
    if (blink < 0.68) oval(x + glance, y - 1, 3, 3.5 * (1 - blink))
  }
}

function chatter(c: Pen, grain: CanvasPattern, t: number, narrow: boolean) {
  function call(
    start: number,
    end: number,
    x: number,
    y: number,
    w: number,
    h: number,
    rot: number,
    label: string,
    tipX: number,
    tipY: number,
    accent = false,
  ) {
    if (t <= start || t >= end) return
    const age = t - start
    const scale =
      (ease(age, 0, 0.13) * 1.13 - 0.13 * ease(age, 0.13, 0.25)) *
      ease(t, end, end - 0.12)
    c.save()
    c.translate(x, y + (1 - scale) * 17)
    c.rotate(rot)
    c.scale(scale, scale)
    const bubble = new Path2D()
    bubble.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2)
    const b = tipX * 0.45
    const tail = new Path2D()
    tail.moveTo(b - 13, h * 0.31)
    tail.lineTo(tipX, tipY)
    tail.lineTo(b + 14, h * 0.29)
    for (const shadow of [true, false]) {
      c.save()
      if (shadow) c.translate(3, 5)
      c.lineWidth = 5
      c.fillStyle = shadow ? ink : accent ? red : paper
      c.strokeStyle = ink
      c.stroke(bubble)
      c.stroke(tail)
      c.fill(tail)
      c.fill(bubble)
      c.restore()
    }
    c.fillStyle = grain
    c.fill(bubble)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = h * 0.68 + 'px Bangers'
    c.fillStyle = accent ? paper : ink
    c.fillText(label, 0, 2, w * 0.78)
    c.restore()
  }
  call(
    0.22,
    1.85,
    817,
    narrow ? 123 : 83,
    202,
    83,
    -0.07,
    'BHAIYA!',
    68,
    narrow ? 92 : 137,
  )
  call(1.22, 2.94, 1019, 123, 171, 78, 0.05, 'IDHAR!', 25, 119, true)
  call(
    2.23,
    3.81,
    narrow ? 666 : 632,
    narrow ? 123 : 64,
    156,
    76,
    -0.15,
    'IDHAR!',
    -38,
    narrow ? 68 : 116,
  )
  call(2.91, 3.95, 1341, 143, 189, 82, 0.12, 'IDHAR!!', -38, 122, true)
  call(4.24, 5.72, 1303, 417, 186, 91, -0.12, 'KAUN?!', 73, 82)
}

export function makeTitle(c: Pen, w: number, h: number, alternate = false) {
  const narrow = w <= h
  const grain = c.createPattern(stock(), 'repeat')!
  const shade = sheet(W / 4, Math.ceil(H / 4))
  shade.scale(0.25, 0.25)
  let background: HTMLCanvasElement | undefined
  let last = -2
  return (age: number, reduced: boolean) => {
    if (alternate) reduced = true
    const frame = reduced ? -1 : Math.floor(age * 24)
    if (frame === last) return
    const initial = last === -2
    last = frame
    if (!reduced) background ??= backdrop()
    c.save()
    if (narrow || alternate) {
      const a = Math.min(h * 0.365, w * 0.85),
        b = h * 0.73 - a
      const cw = Math.min(w - 58, a * 1.14),
        l = Math.min((w - cw) / 2, w - cw - 56)
      if (initial) {
        c.fillStyle = '#ffb31b'
        c.fillRect(0, 0, w, h)
        for (let x = 0; x < w; x += 210)
          for (let y = 0; y < h; y += 210)
            c.drawImage(cover, 0, 605, 214, 214, x, y, 210, 210)
        // Follow the edges of the wordmark so no sliver of street or
        // branches gets cut off against the yellow stock.
        c.save()
        c.translate(narrow ? l : 0, 0)
        c.scale((narrow ? cw : w * 0.365) / 616, (narrow ? a : h * 0.62) / 616)
        c.clip(
          new Path2D(
            'M0 0H425L488 46L560 43L616 127V279L568 420L512 467L470 507L370 605H0Z',
          ),
        )
        c.drawImage(cover, 0, 0)
        c.restore()
      }
      if (alternate) {
        c.restore()
        return
      }
      c.translate(0, a)
      c.rotate(-0.03)
      c.fillStyle = ink
      c.fillRect(-12, -4, w + 40, b + 10)
      c.beginPath()
      c.rect(-6, 0, w + 24, b)
      c.clip()
      c.translate(-6, 0)
      const panelHeight = Math.max(700, Math.min(849, (b * 1060) / w))
      c.scale((w + 24) / 1060, b / panelHeight)
      c.translate(-612, -80)
      c.scale(cover.width / W, cover.height / H)
    } else c.scale(w / W, h / H)
    c.drawImage(reduced ? cover : background!, 0, 0, W, H)
    if (!reduced) {
      const t = age % 6
      const first = pulse(t, 0.06, 1.67) + pulse(t, 2.34, 3.78)
      const second = pulse(t, 1.04, 2.55) + pulse(t, 2.64, 3.82)
      wave(c, grain, false, 0.37 * Math.sin(t * 13) * first)
      wave(c, grain, true, 0.34 * Math.sin((t - 1) * 14) * second)
      atmosphere(c, age, grain)
      search(c, shade, t)
      chatter(c, grain, t, narrow)
    }
    c.restore()
  }
}
