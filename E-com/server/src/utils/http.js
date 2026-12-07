import mongoose from 'mongoose'
import { z } from 'zod'

export class HttpError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function parse(schema, input) {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  throw new HttpError(400, issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message)
}

export function objectId(value) {
  if (!mongoose.isObjectIdOrHexString(value)) throw new HttpError(400, 'Invalid ID.')
  return value
}

export const pagination = {
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(16),
}

export async function pageOf(model, filter, { page, limit }, sort, selection) {
  const query = model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean()
  if (selection) query.select(selection)
  const [items, total] = await Promise.all([query, model.countDocuments(filter)])
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) }
}
