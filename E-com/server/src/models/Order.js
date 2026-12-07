import mongoose from 'mongoose'

export const fulfillmentStatuses = ['Placed', 'Processing', 'Shipped', 'Delivered']
export const orderStatuses = ['Awaiting payment', ...fulfillmentStatuses, 'Payment expired', 'Payment failed', 'Cancelled']

const item = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  slug: { type: String, required: true },
  image: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  priceCents: { type: Number, required: true },
}, { _id: false })

const shipping = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  region: { type: String, required: true },
  postalCode: { type: String, required: true },
  country: { type: String, required: true },
}, { _id: false })

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customerEmail: { type: String, required: true },
  requestId: { type: String, required: true, select: false },
  requestHash: { type: String, required: true, select: false },
  items: { type: [item], required: true },
  shipping: { type: shipping, required: true },
  totalCents: { type: Number, required: true },
  currency: { type: String, default: 'usd' },
  paymentMode: { type: String, enum: ['demo', 'stripe'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'demo', 'failed'], required: true },
  status: { type: String, enum: orderStatuses, required: true },
  stripeSessionId: { type: String, select: false },
  expiresAt: Date,
  paidAt: Date,
}, { timestamps: true })

schema.index({ user: 1, requestId: 1 }, { unique: true })
schema.index({ user: 1, createdAt: -1 })
schema.index({ paymentStatus: 1, expiresAt: 1 })
export const Order = mongoose.model('Order', schema)
