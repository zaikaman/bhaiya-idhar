import express from 'express'
import { registerCalls } from './calls'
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
registerCalls(app, vision)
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
