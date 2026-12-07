import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Package, ShoppingBag } from 'lucide-react'
import { dollars, useResource } from '../api'
import { BackLink, Empty, Loading, Message, Photo, Quantity } from '../components/ui'
import { ProductCard } from '../components/ProductCard'
import { useCart } from '../state/cart'

function ProductDetails({ product }) {
  const [quantity, setQuantity] = useState(1)
  const { items, add } = useCart()
  const inCart = items.find((item) => item.product._id === product._id)?.quantity || 0
  const available = Math.max(0, Math.min(product.stock, 99) - inCart)
  const chosen = Math.min(quantity, available)
  return <section className="detail-grid">
    <div className="detail-photo"><Photo src={product.image} alt={product.name} eager /></div>
    <div className="detail-copy">
      <Link className="product-category" to={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
      <h1>{product.name}</h1>
      <p className="detail-price">{dollars(product.priceCents)}</p>
      <p className="detail-description">{product.description}</p>
      <p className={`stock-label ${product.stock ? '' : 'unavailable'}`}><span />{product.stock ? `${product.stock} in stock` : 'Out of stock'}</p>
      <div className="detail-actions">
        {available > 0 && <Quantity value={chosen} max={available} onChange={setQuantity} label="quantity" />}
        <button className="button primary" disabled={!available} onClick={() => add(product, chosen)}>
          <ShoppingBag size={18} />{available ? 'Add to cart' : product.stock ? 'Available quantity in cart' : 'Out of stock'}
        </button>
      </div>
    </div>
  </section>
}

export function Product() {
  const { slug } = useParams()
  const product = useResource(`/products/${encodeURIComponent(slug)}`)
  const related = useResource(product.data ? `/products/${encodeURIComponent(slug)}/related` : null)
  return <div className="shell screen">
    <BackLink to="/shop">Back to shop</BackLink>
    {product.loading && <Loading label="Loading product…" />}
    {product.error && (product.error.status === 404
      ? <Empty icon={Package} title="Product unavailable" action="Browse gear" />
      : <Message>{product.error.message}</Message>)}
    {product.data && <>
      <ProductDetails key={slug} product={product.data} />
      {related.loading && <Loading label="Loading related gear…" />}
      {related.error && <Message>{related.error.message}</Message>}
      {related.data?.length > 0 && <section className="related">
        <h2>You might also like</h2>
        <div className="product-grid">{related.data.map((item) => <ProductCard key={item._id} product={item} />)}</div>
      </section>}
    </>}
  </div>
}
