import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import { Product } from '../models/Product.js'
import { User } from '../models/User.js'
import { products } from './products.js'

const accounts = [
  { name: 'Demo Customer', email: 'customer@fieldwork.example', password: 'CustomerDemo123!', role: 'customer' },
  { name: 'Demo Admin', email: 'admin@fieldwork.example', password: 'AdminDemo123!', role: 'admin' },
]

try {
  await connectDatabase()
  await Promise.all([Product.init(), User.init()])

  for (const product of products) {
    await Product.updateOne({ slug: product.slug }, { $setOnInsert: product }, { upsert: true })
  }
  for (const { password, ...account } of accounts) {
    const passwordHash = await bcrypt.hash(password, 12)
    await User.updateOne({ email: account.email }, {
      $setOnInsert: { ...account, passwordHash },
    }, { upsert: true })
  }
  console.log(`Seed complete. ${products.length} sample products and ${accounts.length} demo accounts checked.`)
} catch (error) {
  console.error('Seed failed:', error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
