import { Router } from 'express'
import { getProduct, getRelated, listCategories, listProducts } from '../controllers/products.js'

export const productRoutes = Router()
productRoutes.get('/', listProducts)
productRoutes.get('/categories', listCategories)
productRoutes.get('/:slug/related', getRelated)
productRoutes.get('/:slug', getProduct)
