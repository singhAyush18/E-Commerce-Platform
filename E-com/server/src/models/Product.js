import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  tags: { type: [String], default: [] },
  image: { type: String, required: true },
  priceCents: { type: Number, required: true, min: 100 },
  stock: { type: Number, required: true, min: 0 },
  archived: { type: Boolean, default: false },
}, { timestamps: true })

schema.index({ archived: 1, category: 1, priceCents: 1 })
export const Product = mongoose.model('Product', schema)
