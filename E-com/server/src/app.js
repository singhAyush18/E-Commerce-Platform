import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { env } from './config/env.js'
import { stripeWebhook } from './controllers/orders.js'
import { handleError, notFound } from './middleware/errors.js'
import { adminRoutes } from './routes/admin.js'
import { authRoutes } from './routes/auth.js'
import { orderRoutes } from './routes/orders.js'
import { productRoutes } from './routes/products.js'
import { HttpError } from './utils/http.js'

export const app = express()
app.use(helmet({
  strictTransportSecurity: env.cookieSecure ? undefined : false,
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", 'data:', 'https:', 'http:'],
      upgradeInsecureRequests: env.cookieSecure ? [] : null,
    },
  },
}))
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook)

app.use('/api', cors({ origin: env.clientOrigin, credentials: true }), (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  const origin = req.get('Origin')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && origin !== env.clientOrigin) {
    throw new HttpError(403, 'Request origin is not allowed.')
  }
  next()
}, express.json({ limit: '64kb' }), cookieParser())

app.get('/api/health', (_req, res) => {
  const ready = mongoose.connection.readyState === 1
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'database unavailable' })
})
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', notFound)

const clientDist = fileURLToPath(new URL('../../client/dist/', import.meta.url))
if (existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.get('/{*path}', (req, res, next) => {
    if (!req.accepts('html') || req.path.startsWith('/images/') || req.path.startsWith('/assets/')) return next()
    res.sendFile('index.html', { root: clientDist })
  })
}
app.use(notFound, handleError)
