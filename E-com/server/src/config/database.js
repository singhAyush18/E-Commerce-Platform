import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDatabase() {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 })
  const topology = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!topology.setName && topology.msg !== 'isdbgrid') {
    throw new Error('Use a MongoDB replica set or Atlas cluster so checkout can use transactions. See README.md.')
  }
}
