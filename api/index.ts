import express from 'express'
import { registerCalls } from '../server/calls.js'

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

registerCalls(app, vision)
const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
  res.sendStatus(err.status === 413 ? 413 : 400)
}
app.use(errors)

export default app
