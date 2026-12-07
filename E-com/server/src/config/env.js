import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true })

export const env = {
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fieldwork?replicaSet=rs0',
  jwtSecret: process.env.JWT_SECRET || '',
  clientOrigin: new URL(process.env.CLIENT_ORIGIN || 'http://localhost:5173').origin,
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  stripeKey: process.env.STRIPE_SECRET_KEY?.trim() || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || '',
}

export function checkConfig() {
  if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
    throw new Error('PORT must be a valid TCP port.')
  }
  if (Buffer.byteLength(env.jwtSecret) < 32) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 bytes in server/.env.')
  }
  if (env.stripeKey && !env.stripeKey.startsWith('sk_test_')) {
    throw new Error('STRIPE_SECRET_KEY must be a Stripe test secret key.')
  }
  if (env.stripeWebhookSecret && !env.stripeWebhookSecret.startsWith('whsec_')) {
    throw new Error('STRIPE_WEBHOOK_SECRET must be a Stripe webhook signing secret.')
  }
}
