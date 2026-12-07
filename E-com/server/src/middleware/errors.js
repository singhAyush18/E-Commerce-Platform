import { HttpError } from '../utils/http.js'

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'This API endpoint does not exist.'))
}

export function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error)
  if (error.code === 11000) return res.status(409).json({ message: 'This email or product name is already in use.' })
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON request.' })
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' })
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'The supplied data is invalid.' })
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message, code: error.code })
  }
  console.error(error)
  res.status(500).json({ message: 'Something went wrong. Please try again.' })
}
