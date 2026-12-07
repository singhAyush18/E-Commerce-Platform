import { Router } from 'express'
import { cancelOrder, createOrder, getCheckoutMode, getOrder, listOrders, resumeOrder } from '../controllers/orders.js'
import { authenticate } from '../middleware/auth.js'

export const orderRoutes = Router()
orderRoutes.get('/mode', getCheckoutMode)
orderRoutes.use(authenticate)
orderRoutes.post('/', createOrder)
orderRoutes.get('/', listOrders)
orderRoutes.get('/:id', getOrder)
orderRoutes.post('/:id/cancel', cancelOrder)
orderRoutes.post('/:id/resume', resumeOrder)
