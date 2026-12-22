import express from 'express'
import { identify, validate } from './vision'
import { existsSync } from 'node:fs'
if (existsSync('.env')) process.loadEnvFile()
const vision = !!(
  process.env.AI_API_KEY &&
  process.env.AI_BASE_URL &&
  process.env.AI_MODEL
)
const app = express()
app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.set('Permissions-Policy', 'microphone=(self), camera=(self)')
  res.set('X-Content-Type-Options', 'nosniff')
  if (!process.argv.includes('--dev'))
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'self'; base-uri 'none'",
    )
  next()
})
app.use('/wasm', express.static('node_modules/@mediapipe/tasks-vision/wasm'))
app.get('/api/status', (_, res) =>
  res.set('Cache-Control', 'no-store').json({ vision }),
)
const counts = new Map<string, number>()
let busy = 0,
  total = 0
setInterval(() => counts.clear(), 60000).unref()
app.post(
  '/api/identify',
  (req, res, next) => {
    if (!vision) return res.sendStatus(503)
    if (
      req.get('sec-fetch-site') === 'cross-site' ||
      (req.get('origin') &&
        !['http://', 'https://'].some(
          (p) => p + req.get('host') === req.get('origin'),
        ))
    )
      return res.sendStatus(403)
    if (!req.is('application/json')) return res.sendStatus(415)
    const client = req.ip || 'local',
      count = counts.get(client) || 0
    if (
      count >= 24 ||
      busy >= 4 ||
      total >= Number(process.env.CALL_LIMIT || 500)
    )
      return res.sendStatus(429)
    counts.set(client, count + 1)
    next()
  },
  express.json({ limit: 1000000 }),
  async (req, res) => {
    if (busy >= 4) return res.sendStatus(429)
    busy++
    const controller = new AbortController()
    res.on('close', () => controller.abort())
    try {
      try {
        await validate(req.body)
      } catch {
        return res.sendStatus(400)
      }
      if (total >= Number(process.env.CALL_LIMIT || 500))
        return res.sendStatus(429)
      total++
      const matches = await identify(
        req.body,
        AbortSignal.any([controller.signal, AbortSignal.timeout(24000)]),
      )
      res.json({ requestId: req.body.requestId, mode: 'vision', matches })
    } catch {
      res.status(502).json({ error: 'vision_unavailable' })
    } finally {
      busy--
    }
  },
)
const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
  res.sendStatus(err.status === 413 ? 413 : 400)
}
app.use(errors)
if (process.argv.includes('--dev')) {
  const vite = await import('vite')
  app.use(
    (await vite.createServer({ server: { middlewareMode: true } })).middlewares,
  )
} else app.use(express.static('dist'))
const port = Number(process.env.PORT || 3000)
app.listen(port, process.argv.includes('--dev') ? '127.0.0.1' : '0.0.0.0', () =>
  console.log('Bhaiya, Idhar! http://127.0.0.1:' + port),
)
