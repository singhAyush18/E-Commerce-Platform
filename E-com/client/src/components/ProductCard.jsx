import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { dollars } from '../api'
import { useCart } from '../state/cart'
import { Photo } from './ui'

export function ProductCard({ product, eager }) {
  const { add } = useCart()
  const href = `/products/${product.slug}`
  return <article className="product-card">
    <Link to={href} className="product-photo" aria-label={product.name}>
      <Photo src={product.image} alt={product.name} eager={eager} />
      {product.stock === 0 && <span className="sold-out">Sold out</span>}
    </Link>
    <div className="product-body">
      <p className="product-category">{product.category}</p>
      <h3><Link to={href}>{product.name}</Link></h3>
      <div className="product-bottom">
        <strong>{dollars(product.priceCents)}</strong>
        <button className="button icon add-icon" type="button" disabled={!product.stock} onClick={() => add(product)}
          aria-label={`Add ${product.name} to cart`} title={product.stock ? 'Add to cart' : 'Sold out'}><Plus size={19} strokeWidth={1.75} /></button>
      </div>
    </div>
  </article>
}
