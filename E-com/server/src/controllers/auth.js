import bcrypt from 'bcrypt'
import { z } from 'zod'
import { User } from '../models/User.js'
import { clearSession, setSession } from '../middleware/auth.js'
import { HttpError, parse } from '../utils/http.js'

const email = z.string().trim().toLowerCase().max(254).pipe(z.email())
const password = z.string().min(8, 'Use at least 8 characters.').max(72)
  .refine((value) => Buffer.byteLength(value) <= 72, 'Password must be at most 72 bytes.')
const credentials = z.object({ email, password })
const registration = credentials.extend({ name: z.string().trim().min(2).max(80) })

function sendUser(res, user, status = 200) {
  res.status(status).json({ _id: user._id, name: user.name, email: user.email, role: user.role })
}

export async function register(req, res) {
  const { name, email, password } = parse(registration, req.body)
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) })
  setSession(res, user)
  sendUser(res, user, 201)
}

export async function login(req, res) {
  const { email, password } = parse(credentials, req.body)
  const user = await User.findOne({ email }).select('+passwordHash')
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.')
  }
  setSession(res, user)
  sendUser(res, user)
}

export function me(req, res) {
  sendUser(res, req.user)
}

export function logout(_req, res) {
  clearSession(res)
  res.status(204).end()
}
