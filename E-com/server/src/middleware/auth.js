import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { HttpError } from '../utils/http.js'

const sessionAge = 7 * 24 * 60 * 60
const cookieName = 'fieldwork_session'
const options = { httpOnly: true, sameSite: 'lax', secure: env.cookieSecure, path: '/' }
const tokenOptions = { issuer: 'fieldwork-supply', audience: 'fieldwork-web' }

export function setSession(res, user) {
  const token = jwt.sign({}, env.jwtSecret, {
    ...tokenOptions,
    algorithm: 'HS256',
    subject: String(user._id),
    expiresIn: sessionAge,
  })
  res.cookie(cookieName, token, { ...options, maxAge: sessionAge * 1000 })
}

export function clearSession(res) {
  res.clearCookie(cookieName, options)
}

export async function authenticate(req, _res, next) {
  let subject
  try {
    subject = jwt.verify(req.cookies[cookieName], env.jwtSecret, {
      ...tokenOptions, algorithms: ['HS256'],
    }).sub
  } catch {
    throw new HttpError(401, 'Please sign in to continue.')
  }
  const user = await User.findById(subject).select('name email role').lean()
  if (!user) throw new HttpError(401, 'Please sign in to continue.')
  req.user = user
  next()
}

export function adminOnly(req, _res, next) {
  if (req.user.role !== 'admin') throw new HttpError(403, 'Administrator access is required.')
  next()
}
