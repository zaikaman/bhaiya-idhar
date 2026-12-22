import express from 'express'
import { identify, validate } from './vision.js'
import { student } from './student.js'
import { validQuestion } from '../src/caller.js'
export function registerCalls(app: express.Express, vision: boolean) {
  const counts = new Map<string, number>()
  let busy = 0,
    total = 0
  setInterval(() => counts.clear(), 60000).unref()
  app.post(
    ['/api/identify', '/api/student'],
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
          if (req.path === '/api/student') {
            if (!validQuestion(req.body)) throw Error()
          } else await validate(req.body)
        } catch {
          return res.sendStatus(400)
        }
        if (total >= Number(process.env.CALL_LIMIT || 500))
          return res.sendStatus(429)
        total++
        if (req.path === '/api/student') {
          const line = await student(
            req.body,
            AbortSignal.any([controller.signal, AbortSignal.timeout(8500)]),
          )
          return res.json({
            requestId: req.body.requestId,
            mode: 'student',
            line,
          })
        }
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
}
