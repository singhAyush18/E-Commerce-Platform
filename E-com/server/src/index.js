import mongoose from 'mongoose'
import { app } from './app.js'
import { connectDatabase } from './config/database.js'
import { checkConfig, env } from './config/env.js'
import { stripe } from './config/stripe.js'
import { Order } from './models/Order.js'
import { Product } from './models/Product.js'
import { User } from './models/User.js'
import { reconcileExpiredOrders } from './services/checkout.js'

try {
  checkConfig()
  await connectDatabase()
  await Promise.all([Order.init(), Product.init(), User.init()])
  const server = app.listen(env.port, () => {
    console.log(`Fieldwork API listening on port ${env.port} (${stripe ? 'Stripe test' : 'demo'} checkout)`)
  })

  let reconciling = false
  const timer = setInterval(async () => {
    if (reconciling) return
    reconciling = true
    try {
      await reconcileExpiredOrders()
    } catch (error) {
      console.error('Order reconciliation failed:', error.message)
    } finally {
      reconciling = false
    }
  }, 60_000)
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      clearInterval(timer)
      server.close(async () => {
        await mongoose.disconnect()
        process.exit(0)
      })
    })
  }
} catch (error) {
  console.error('Could not start the API:', error.message)
  await mongoose.disconnect()
  process.exitCode = 1
}
