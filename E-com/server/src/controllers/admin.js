import { z } from 'zod'
import { Order, fulfillmentStatuses, orderStatuses } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { User } from '../models/User.js'
import { HttpError, objectId, pageOf, pagination, parse } from '../utils/http.js'

const placedOrders = { paymentStatus: { $in: ['paid', 'demo'] } }

export async function summary(_req, res) {
  const [products, users, orders, revenue] = await Promise.all([
    Product.countDocuments({ archived: false }),
    User.countDocuments(),
    Order.countDocuments(placedOrders),
    Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalCents' } } },
    ]),
  ])
  res.json({ products, users, orders, revenueCents: revenue[0]?.total || 0 })
}

export async function inventory(req, res) {
  res.json(await pageOf(Product, { archived: false }, parse(z.object(pagination), req.query), { createdAt: -1 }))
}

export async function allOrders(req, res) {
  const options = parse(z.object({ ...pagination, status: z.enum(orderStatuses).optional() }), req.query)
  res.json(await pageOf(Order, options.status ? { status: options.status } : {}, options, { createdAt: -1 }))
}

export async function updateStatus(req, res) {
  const { status } = parse(z.object({ status: z.enum(fulfillmentStatuses) }), req.body)
  const id = objectId(req.params.id)
  const order = await Order.findById(id)
  if (!order) throw new HttpError(404, 'Order not found.')
  const index = fulfillmentStatuses.indexOf(order.status)
  if (index < 0 || fulfillmentStatuses.indexOf(status) - index !== 1) {
    throw new HttpError(409, 'Choose the next fulfillment status for this order.')
  }
  const updated = await Order.findOneAndUpdate({ _id: id, status: order.status }, { status }, { new: true })
  if (!updated) throw new HttpError(409, 'The order has already changed. Refresh and try again.')
  res.json(updated)
}
