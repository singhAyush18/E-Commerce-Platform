import { z } from 'zod'
import { Product } from '../models/Product.js'
import { HttpError, objectId, pageOf, pagination, parse } from '../utils/http.js'

const active = { archived: false }
const cents = z.coerce.number().int().min(0).max(1000000)
const catalogQuery = z.object({
  ...pagination,
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  sort: z.enum(['featured', 'price-asc', 'price-desc']).default('featured'),
  min: cents.optional(),
  max: cents.optional(),
  ids: z.string().max(1249).optional(),
}).refine(({ min, max }) => min === undefined || max === undefined || min <= max, {
  message: 'Minimum price cannot exceed maximum price.',
})

const allowedImage = (value) => /^\/images\/[a-zA-Z0-9._-]+$/.test(value) ||
  (URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol))
const productInput = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2500),
  category: z.string().trim().min(2).max(60),
  image: z.string().trim().max(1500).refine(allowedImage, 'Use a valid image URL or a local /images/ file.'),
  priceCents: z.number().int().min(100).max(1000000),
  stock: z.number().int().min(0).max(1000000),
  tags: z.array(z.string().trim().min(1).max(40).toLowerCase()).max(16).optional(),
})
const sorts = {
  featured: { createdAt: 1, _id: 1 },
  'price-asc': { priceCents: 1, _id: 1 },
  'price-desc': { priceCents: -1, _id: 1 },
}

export async function listProducts(req, res) {
  const options = parse(catalogQuery, req.query)
  const { q, category, sort, min, max, ids } = options
  const filter = { ...active }
  if (q) filter.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
  if (category) filter.category = category
  if (min !== undefined) filter.priceCents = { $gte: min }
  if (max !== undefined) filter.priceCents = { ...filter.priceCents, $lte: max }
  if (ids) filter._id = { $in: ids.split(',').map(objectId) }
  res.json(await pageOf(Product, filter, options, sorts[sort]))
}

export async function listCategories(_req, res) {
  res.json((await Product.distinct('category', active)).sort((first, second) => first.localeCompare(second)))
}

async function findProduct(slug) {
  if (slug.length > 140) throw new HttpError(404, 'Product not found.')
  const product = await Product.findOne({ ...active, slug }).lean()
  if (!product) throw new HttpError(404, 'Product not found.')
  return product
}

export async function getProduct(req, res) {
  res.json(await findProduct(req.params.slug))
}

export async function getRelated(req, res) {
  const product = await findProduct(req.params.slug)
  const candidates = await Product.find({
    ...active,
    _id: { $ne: product._id },
    stock: { $gt: 0 },
    $or: [{ category: product.category }, { tags: { $in: product.tags } }],
  }).lean()
  const tags = new Set(product.tags)
  const score = (candidate) => Number(candidate.category === product.category) * 3 +
    candidate.tags.filter((tag) => tags.has(tag)).length * 2
  res.json(candidates.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name)).slice(0, 4))
}

export async function createProduct(req, res) {
  const input = parse(productInput, req.body)
  const slug = input.name.normalize('NFKD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (!slug) throw new HttpError(400, 'Product name must contain at least one Latin letter or number.')
  res.status(201).json(await Product.create({ ...input, slug, tags: [...new Set(input.tags ?? [])] }))
}

export async function updateProduct(req, res) {
  const { expectedStock, ...input } = parse(productInput.partial().extend({
    expectedStock: z.number().int().min(0).optional(),
  }), req.body)
  if (!Object.keys(input).length) throw new HttpError(400, 'Provide at least one field to update.')
  if (input.tags) input.tags = [...new Set(input.tags)]
  const filter = { _id: objectId(req.params.id), ...active }
  const condition = expectedStock === undefined ? filter : { ...filter, stock: expectedStock }
  const product = await Product.findOneAndUpdate(condition, input, { new: true, runValidators: true })
  if (!product) {
    if (expectedStock !== undefined && await Product.exists(filter)) {
      throw new HttpError(409, 'Stock changed while you were editing. Reopen this product before updating inventory.', 'stock_changed')
    }
    throw new HttpError(404, 'Product not found.')
  }
  res.json(product)
}

export async function deleteProduct(req, res) {
  const product = await Product.findOneAndUpdate({ _id: objectId(req.params.id), ...active }, { archived: true })
  if (!product) throw new HttpError(404, 'Product not found.')
  res.status(204).end()
}
