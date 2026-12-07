import { z } from 'zod'
import { env } from '../config/env.js'
import { stripe } from '../config/stripe.js'
import { Order } from '../models/Order.js'
import { applyStripeSession, checkoutSession, publicOrder, reserveOrder } from '../services/checkout.js'
import { HttpError, objectId, pageOf, pagination, parse } from '../utils/http.js'

const text = (max, min = 2) => z.string().trim().min(min).max(max)
const shipping = z.object({
  name: text(100), address: text(200), city: text(80),
  region: text(80, 1), postalCode: text(24, 1), country: text(80),
})
const orderInput = z.object({
  requestId: z.uuid(),
  shipping,
  items: z.array(z.object({
    productId: z.string().regex(/^[a-f0-9]{24}$/i).toLowerCase(),
    quantity: z.number().int().min(1).max(99),
  })).min(1).max(50).refine(
    (items) => new Set(items.map((item) => item.productId)).size === items.length,
    'Each product must appear once.',
  ),
})

async function withStripe(operation) {
  try {
    return await operation()
  } catch (error) {
    if (!error.type?.startsWith('Stripe')) throw error
    console.error('Stripe request failed:', error.type, error.code || error.statusCode)
    throw new HttpError(502, 'Stripe is temporarily unavailable. Please try again.')
  }
}

function orderFor(req) {
  return Order.findOne({ _id: objectId(req.params.id), user: req.user._id }).select('+stripeSessionId')
}

export function getCheckoutMode(_req, res) {
  res.json({ mode: stripe ? 'stripe' : 'demo' })
}

export async function createOrder(req, res) {
  const order = await reserveOrder(req.user, parse(orderInput, req.body))
  await sendCheckout(order, res, 201)
}

export async function resumeOrder(req, res) {
  const order = await orderFor(req)
  if (!order) throw new HttpError(404, 'Order not found.')
  await sendCheckout(order, res, 200)
}

async function sendCheckout(order, res, status) {
  if (order.paymentStatus === 'failed') throw new HttpError(409, 'This checkout has ended. Start a new checkout.', 'checkout_ended')
  if (order.paymentStatus !== 'pending') return res.status(status).json({ order: publicOrder(order) })

  const session = await withStripe(() => checkoutSession(order))
  const current = await applyStripeSession(order, session)
  if (current.paymentStatus === 'failed') throw new HttpError(409, 'This checkout has ended. Start a new checkout.', 'checkout_ended')
  res.status(status).json({ order: publicOrder(current), checkoutUrl: session.status === 'open' ? session.url : undefined })
}

export async function listOrders(req, res) {
  res.json(await pageOf(Order, { user: req.user._id }, parse(z.object(pagination), req.query), { createdAt: -1 }))
}

export async function getOrder(req, res) {
  let order = await orderFor(req)
  if (!order) throw new HttpError(404, 'Order not found.')
  const { session_id: sessionId } = parse(z.object({ session_id: z.string().max(255).regex(/^cs_test_[a-zA-Z0-9_]+$/).optional() }), req.query)
  if (sessionId && stripe && order.paymentMode === 'stripe' && order.paymentStatus === 'pending') {
    const session = await withStripe(() => stripe.checkout.sessions.retrieve(sessionId))
    order = await applyStripeSession(order, session)
  }
  res.json(publicOrder(order))
}

export async function cancelOrder(req, res) {
  const order = await orderFor(req)
  if (!order) throw new HttpError(404, 'Order not found.')
  if (order.paymentStatus !== 'pending' || !stripe) throw new HttpError(409, 'This order cannot be cancelled.')
  if (!order.stripeSessionId) throw new HttpError(409, 'This payment session is still initializing or expiring. Try again later.')

  const session = await withStripe(async () => {
    const current = await stripe.checkout.sessions.retrieve(order.stripeSessionId)
    if (current.status !== 'open') return current
    try {
      return await stripe.checkout.sessions.expire(current.id)
    } catch (error) {
      if (error.type !== 'StripeInvalidRequestError') throw error
      return stripe.checkout.sessions.retrieve(current.id)
    }
  })
  const current = await applyStripeSession(order, session, 'Cancelled')
  if (current.paymentStatus !== 'failed') throw new HttpError(409, 'Stripe has already received this payment or is processing it.')
  res.json(publicOrder(current))
}

export async function stripeWebhook(req, res) {
  if (!stripe) throw new HttpError(503, 'Stripe test mode is unavailable.')
  let event
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('Stripe-Signature'), env.stripeWebhookSecret)
  } catch {
    throw new HttpError(400, 'Invalid Stripe webhook signature.')
  }
  const statuses = {
    'checkout.session.completed': 'Payment expired',
    'checkout.session.async_payment_succeeded': 'Payment expired',
    'checkout.session.async_payment_failed': 'Payment failed',
    'checkout.session.expired': 'Payment expired',
  }
  const endedStatus = statuses[event.type]
  if (endedStatus && event.livemode === false) {
    const session = event.data.object
    if (session.metadata?.orderId && /^[a-f0-9]{24}$/i.test(session.metadata.orderId)) {
      const order = await Order.findOne({ _id: session.metadata.orderId, paymentMode: 'stripe' }).select('+stripeSessionId')
      if (order) await applyStripeSession(order, session, endedStatus)
    }
  }
  res.json({ received: true })
}
