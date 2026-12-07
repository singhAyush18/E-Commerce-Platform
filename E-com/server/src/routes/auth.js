import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { login, logout, me, register } from '../controllers/auth.js'
import { authenticate } from '../middleware/auth.js'

const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please try again in a few minutes.' },
})

export const authRoutes = Router()
authRoutes.post('/register', limit, register)
authRoutes.post('/login', limit, login)
authRoutes.post('/logout', logout)
authRoutes.get('/me', authenticate, me)
