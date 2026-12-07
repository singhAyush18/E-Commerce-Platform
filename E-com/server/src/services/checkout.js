import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { stripe } from '../config/stripe.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { HttpError } from '../utils/http.js'

export async function reserveOrder(user, { requestId, shipping, items }) {
  const sortedItems = [...items].sort((a, b) => a.productId.localeCompare(b.productId))
  const requestHash = createHash('sha256').update(JSON.stringify({ shipping, items: sortedItems })).digest('hex')
  const filter = { user: user._id, requestId }
  const findExisting = () => Order.findOne(filter).select('+requestHash +stripeSessionId')
  let order
  try {
    order = await mongoose.connection.transaction(async (session) => {
      const previous = await findExisting().session(session)
      if (previous) return previous

      const lines = []
      for (const { productId, quantity } of sortedItems) {
        const product = await Product.findOneAndUpdate(
          { _id: productId, archived: false, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { session, new: true },
        )
        if (!product) throw new HttpError(409, 'A product is unavailable in the quantity requested. Review your cart.')
        const { _id, name, slug, image, priceCents } = product
        lines.push({ product: _id, name, slug, image, priceCents, quantity })
      }
      const totalCents = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0)
      if (totalCents > 99_999_999) throw new HttpError(400, 'The total exceeds the checkout limit.')

      const [created] = await Order.create([{
        ...filter,
        requestHash,
        customerEmail: user.email,
        shipping,
        items: lines,
        totalCents,
        paymentMode: stripe ? 'stripe' : 'demo',
        paymentStatus: stripe ? 'pending' : 'demo',
        status: stripe ? 'Awaiting payment' : 'Placed',
        expiresAt: stripe ? new Date(Math.floor(Date.now() / 1000) * 1000 + 2 * 60 * 60_000) : undefined,
      }], { session })
      return created
    })
  } catch (error) {
    if (error.code !== 11000) throw error
    order = await findExisting()
    if (!order) throw error
  }
  if (order.requestHash !== requestHash) {
    throw new HttpError(409, 'This checkout request was already used with different details.')
  }
  return order
}

export function publicOrder(order) {
  const details = order.toObject()
  for (const field of ['requestId', 'requestHash', 'stripeSessionId', '__v']) delete details[field]
  return details
}

function sessionMatches(order, session) {
  return session.livemode === false &&
    session.mode === 'payment' &&
    session.client_reference_id === String(order._id) &&
    session.metadata?.orderId === String(order._id) &&
    (!order.stripeSessionId || order.stripeSessionId === session.id)
}

export async function releaseOrder(orderId, status) {
  await mongoose.connection.transaction(async (session) => {
    const order = await Order.findOneAndUpdate(
      { _id: orderId, paymentMode: 'stripe', paymentStatus: 'pending' },
      { status, paymentStatus: 'failed' }, { session },
    )
    if (!order) return

    for (const item of order.items) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }, { session })
    }
  })
}

export async function applyStripeSession(order, session, endedStatus = 'Payment expired') {
  if (!sessionMatches(order, session)) throw new HttpError(400, 'Invalid Stripe session for this order.')

  if (session.status === 'complete' && session.payment_status === 'paid') {
    if (session.amount_total !== order.totalCents || session.currency !== order.currency) {
      throw new HttpError(400, 'Stripe payment total or currency does not match the order.')
    }
    await Order.updateOne(
      { _id: order._id, paymentMode: 'stripe', paymentStatus: 'pending' },
      { paymentStatus: 'paid', status: 'Placed', paidAt: new Date(), stripeSessionId: session.id },
    )
  } else if (session.status === 'expired' || endedStatus === 'Payment failed') {
    await releaseOrder(order._id, endedStatus)
  }
  return Order.findById(order._id)
}

export async function checkoutSession(order) {
  if (!stripe) throw new HttpError(503, 'Stripe is currently unavailable. Try again later.')
  if (order.stripeSessionId) return stripe.checkout.sessions.retrieve(order.stripeSessionId)
  if (order.expiresAt.getTime() - Date.now() < 31 * 60_000) {
    throw new HttpError(409, 'This reservation is no longer accepting new payment sessions. Review it in Orders.')
  }

  const orderId = String(order._id)
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: order.customerEmail,
    client_reference_id: orderId,
    metadata: { orderId },
    expires_at: Math.floor(order.expiresAt.getTime() / 1000),
    success_url: `${env.clientOrigin}/orders/${orderId}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.clientOrigin}/orders/${orderId}?cancelled=1`,
    line_items: order.items.map((line) => ({
      price_data: { currency: order.currency, unit_amount: line.priceCents, product_data: { name: line.name } },
      quantity: line.quantity,
    })),
  }, { idempotencyKey: `fieldwork-checkout-${orderId}` })
  await Order.updateOne({ _id: order._id, stripeSessionId: { $exists: false } }, { stripeSessionId: session.id })
  return session
}

async function findExpiredSession(order) {
  if (order.stripeSessionId) return stripe.checkout.sessions.retrieve(order.stripeSessionId)

  // Look for sessions Stripe may have accepted before a connection failure prevented saving the ID.
  const sessions = stripe.checkout.sessions.list({
    created: {
      gte: Math.floor(order.createdAt.getTime() / 1000) - 120,
      lte: Math.floor(order.expiresAt.getTime() / 1000),
    },
    limit: 100,
  })
  for await (const session of sessions) {
    if (sessionMatches(order, session)) return session
  }
  return null
}

export async function reconcileExpiredOrders() {
  if (!stripe) return
  const orders = await Order.find({
    paymentMode: 'stripe', paymentStatus: 'pending', expiresAt: { $lte: new Date(Date.now() - 60_000) },
  }).sort('expiresAt').limit(20).select('+stripeSessionId')
  for (const order of orders) {
    try {
      const session = await findExpiredSession(order)
      if (!session) await releaseOrder(order._id, 'Payment expired')
      else await applyStripeSession(order, session)
    } catch (error) {
      console.error('Stripe reconciliation failed for order', String(order._id), error.message)
    }
  }
}
