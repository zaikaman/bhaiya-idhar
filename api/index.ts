import express from 'express'
import { identify, validate } from '../server/vision.js'

const vision = !!(
  process.env.AI_API_KEY &&
  process.env.AI_BASE_URL &&
  process.env.AI_MODEL
)

const app = express()
app.disable('x-powered-by')

app.get('/api/status', (_req, res) =>
  res.set('Cache-Control', 'no-store').json({ vision }),
)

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
    next()
  },
  express.json({ limit: 1000000 }),
  async (req, res) => {
    const controller = new AbortController()
    res.on('close', () => controller.abort())
    try {
      try {
        await validate(req.body)
      } catch {
        return res.sendStatus(400)
      }
      const matches = await identify(
        req.body,
        AbortSignal.any([controller.signal, AbortSignal.timeout(24000)]),
      )
      res.json({ requestId: req.body.requestId, mode: 'vision', matches })
    } catch {
      res.status(502).json({ error: 'vision_unavailable' })
    }
  },
)

const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
  res.sendStatus(err.status === 413 ? 413 : 400)
}
app.use(errors)

export default app
