import { Router } from 'express'
import { allOrders, inventory, summary, updateStatus } from '../controllers/admin.js'
import { createProduct, deleteProduct, updateProduct } from '../controllers/products.js'
import { adminOnly, authenticate } from '../middleware/auth.js'

export const adminRoutes = Router()
adminRoutes.use(authenticate, adminOnly)
adminRoutes.get('/summary', summary)
adminRoutes.get('/products', inventory)
adminRoutes.post('/products', createProduct)
adminRoutes.patch('/products/:id', updateProduct)
adminRoutes.delete('/products/:id', deleteProduct)
adminRoutes.get('/orders', allOrders)
adminRoutes.patch('/orders/:id/status', updateStatus)
