import { brush, cream, ink, red, gold, blue, type Pen } from './ink'
import type { World } from './game'
import { lights, type Frame } from './scene'

export function barricade(c: Pen) {
  const { line, path, at, end, oval } = brush(c)
  for (const x of [-72, 72]) {
    line([x - 10, 0, x, -82, x + 11, 0], 8)
    line([x - 10, 0, x, -82, x + 11, 0], 3, gold)
    oval(x, -82, 6, 7, red, 2)
    oval(x - 2, -85, 2, 2, cream)
  }
  path('M-100 -72L100 -75L100 -42L-100 -39Z', gold, 3)
  for (let x = -93; x < 90; x += 26) {
    at(x, -55 - x * 0.015)
    path('M-7 14L6 -14H19L6 14Z', ink, 0)
    end()
  }
  path('M-40 -82H42L39 -34L-36 -33Z', red, 3)
  c.font = '700 25px Khand'
  c.textAlign = 'center'
  c.fillStyle = cream
  c.fillText('CLOSED', 1, -50)
}

export function umbrella(c: Pen, i: number) {
  const { at, end, path, line, oval } = brush(c)
  const color = [red, blue, gold, '#248578'][Math.floor(i / 3) % 4]
  at(0, -193, i % 2 ? 0.09 : -0.12)
  line([0, -57, 0, 91], 5)
  line([1, -57, 1, 91], 2, cream)
  path(
    'M-88 3C-76 -62 63 -76 88 3Q79 -6 57 4Q45 -6 29 4Q13 -6 0 4Q-17 -6 -30 4Q-45 -6 -58 4Q-71 -6 -88 3Z',
    color,
    3,
  )
  path(
    'M-59 1Q-49 -35 -1 -48Q-22 -37 -30 2Q-44 -5 -59 1M28 0Q19 -36 0 -48Q45 -38 57 0Q44 -6 28 0',
    cream,
    1.5,
  )
  path('M-79 -11Q-51 -50 4 -48', '', 2.6, cream)
  oval(0, -51, 4, 4)
  end()
}

export function rickshaw(c: Pen) {
  const { line, path, at, end, oval } = brush(c)
  oval(-8, -1, 154, 9, ink)
  for (const x of [-92, 100]) {
    oval(x, -28, 28, 28, ink, 2.5, cream)
    oval(x, -28, 16, 16, '#897f71', 2)
    oval(x, -28, 7, 7, gold, 3)
    for (let j = 0; j < 6; j++) {
      at(x, -28, (j * Math.PI) / 3)
      line([1, -10, 0, -13], 2.5, cream)
      end()
    }
  }
  path(
    'M-146 -36L-148 -154Q-145 -190 -115 -194L58 -193Q88 -191 99 -152L133 -90L127 -54L66 -52L43 -26L-59 -27Q-70 -88 -122 -52L-128 -30Z',
    '#1b2729',
    4,
  )
  path(
    'M-141 -148L-144 -167Q-139 -191 -115 -192L59 -190Q85 -188 97 -152Z',
    gold,
    3,
  )
  path('M-76 -146L14 -146L14 -43L-52 -43Q-60 -61 -76 -63Z', blue, 3)
  path('M-72 -100L-56 -98L-43 -70H-4V-48H-50L-73 -66Z', ink)
  path('M26 -147H80L111 -89H25Z', cream, 3)
  path('M30 -145H76L104 -94H30Z', blue)
  path('M90 -146H101L133 -92H119Z', blue)
  oval(51, -122, 15, 14, '#f79945', 3)
  path(
    'M35 -121Q34 -142 55 -139L70 -133L51 -128L47 -119Z M32 -92L39 -111L52 -112L63 -102L89 -105L90 -98L67 -92Z',
    ink,
  )
  oval(60, -123, 2, 2)
  line([71, -138, 87, -112], 3, cream)
  path(
    'M-149 -98L-80 -95V-82L-148 -84Z M18 -91L132 -93L146 -69L139 -51L86 -53L58 -28H18Z',
    gold,
    3,
  )
  path('M66 -49Q95 -82 138 -44L142 -34L64 -35Z', gold, 4)
  oval(131, -78, 13, 14, cream, 4)
  path('M144 -83L225 -107L220 -57L144 -72Z', '#fff4b567', 0)
  path('M-142 -80H-130V-57H-142Z', red)
  line([-139, -169, -129, -181, -88, -186, 26, -184], 3, cream)
  line([-195, -83, -122, -83], 3, cream)
  line([-175, -69, -155, -69], 4, ink)
  line([-203, -34, -145, -34], 2, ink)
  for (let i = 0; i < 3; i++)
    line([147 + i * 8, -88 - i * 7, 151 + i * 12, -97 - i * 8], 3, cream)
}

// The light mask and drops are baked into the same frame as the candidates.
export function weather(c: Pen, f: Frame, w: World, t: number) {
  const { width, height, u, project } = f
  const { line } = brush(c)
  if (w.rules.includes('power')) {
    c.save()
    c.beginPath()
    c.rect(0, 0, width, height)
    for (const pool of lights(w)) {
      const { x, y } = project(pool, 0.98)
      c.moveTo(x + pool.rx * u, y)
      c.ellipse(
        x,
        y,
        pool.rx * u,
        pool.rz * u * (w.tall ? 0.72 : 0.74),
        0,
        0,
        Math.PI * 2,
        true,
      )
    }
    c.fillStyle = '#07182aeb'
    c.fill()
    c.restore()
  }
  if (w.rules.includes('rain')) {
    c.fillStyle = '#26557325'
    c.fillRect(0, 0, width, height)
    for (let i = 0; i < 215; i++) {
      const speed = 0.74 + (i % 7) / 10
      const y = height * ((i * 0.618 + t * speed) % 1)
      const x = (width * (1 + ((i * 0.317) % 1)) - y * 0.3) % width
      line([x, y, x - 0.09 * u * speed, y + 0.3 * u * speed], 1.3, '#e7faff85')
    }
  }
}

// A bounding gait with the near and far paws on opposing strides.
export function biscuit(c: Pen, t: number) {
  const { at, end, path, line, oval } = brush(c)
  const fur = '#f6952f',
    phase = t * 13
  const bounce = Math.abs(Math.sin(phase)) * 4
  function legs(side: number) {
    for (const x of [-21, 19]) {
      const stride = Math.sin(phase) * side * Math.sign(x)
      const lift = Math.max(0, Math.cos(phase) * side * Math.sign(x)) * 7
      const paw = x + stride * 13
      const points = [
        x,
        -24 - bounce,
        x + 6 * stride + 3,
        -12 - lift,
        paw,
        -3 - lift,
        paw - 5,
        -3 - lift,
      ]
      line(points, 9)
      line(points, 5, side === 1 ? fur : '#b35b22')
      oval(paw - 4, -3 - lift, 4, 2, cream, 1)
    }
  }
  legs(-1)
  at(0, -bounce)
  at(27, -31, 0.3 * Math.sin(phase))
  path('M-4 8Q12 5 16 -9Q17 -21 6 -22Q26 -29 26 -11Q22 9 2 14Z', fur, 2.7)
  path('M14 -15L25 -11Q29 -27 6 -22Z', cream, 1)
  end()
  path(
    'M-31 -44Q-3 -34 19 -39Q38 -40 32 -21Q28 -12 15 -16L-21 -12Q-35 -12 -31 -44Z',
    fur,
    2.7,
  )
  path('M-29 -38Q-17 -16 14 -17L-22 -13Q-32 -16 -29 -38', cream, 0)
  line([-32, -32, -20, -39], 6, red)
  oval(-29, -29, 4, 4, gold, 1.8)
  at(-32, -47, 0.08 * Math.sin(phase))
  path(
    'M-12 -4L-9 -22L2 -14Q19 -11 11 5Q6 14 -14 13Q-27 11 -23 1L-14 0Z',
    fur,
    2.6,
  )
  path('M6 -11Q12 -17 27 -13Q22 -2 11 2Z', '#af4920', 2)
  path('M-24 0L-11 -3Q-1 6 6 6Q-10 21 -21 10Z', cream, 1.5)
  oval(-22, 1, 5, 4)
  oval(-7, -6, 5, 6, cream, 1.5)
  oval(-9, -5, 2.8, 3.8)
  path('M-17 9Q-8 12 -1 6Q-6 17 -17 9Z', ink)
  path('M-13 11Q-15 24 -8 20L-6 10Z', '#ff6d55', 1.6)
  end()
  end()
  legs(1)
}
