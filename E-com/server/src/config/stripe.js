import Stripe from 'stripe'
import { env } from './env.js'

export const stripe = env.stripeKey && env.stripeWebhookSecret
  ? new Stripe(env.stripeKey, { maxNetworkRetries: 2, timeout: 12000 })
  : null
