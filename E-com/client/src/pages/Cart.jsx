import { Link } from 'react-router-dom'
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react'
import { dollars, useResource } from '../api'
import { useCart } from '../state/cart'
import { BackLink, Empty, Loading, Message, Photo, Quantity } from '../components/ui'

export function useCartProducts() {
  const { items } = useCart()
  const ids = items.map(({ product }) => product._id).join(',')
  const resource = useResource(ids ? `/products?ids=${ids}&limit=50` : null)
  const current = new Map(resource.data?.items.map((product) => [product._id, product]))
  const lines = items.map(({ product, quantity }) => {
    const live = current.get(product._id)
    return {
      product: live || product,
      quantity,
      stock: resource.data ? (live?.stock || 0) : product.stock,
      discontinued: Boolean(resource.data && !live),
    }
  })
  const total = lines.reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0)
  return { ...resource, lines, total, valid: Boolean(resource.data && lines.every(({ stock, quantity }) => stock >= quantity)) }
}

export function OrderSummary({ total, children }) {
  return <aside className="panel summary-panel">
    <h2>Order summary</h2>
    <dl>
      <div><dt>Subtotal</dt><dd>{dollars(total)}</dd></div>
      <div><dt>Shipping</dt><dd>Free</dd></div>
      <div className="summary-total"><dt>Total <small>USD</small></dt><dd>{dollars(total)}</dd></div>
    </dl>
    {children}
  </aside>
}

export function Cart() {
  const { count, change } = useCart()
  const { lines, total, valid, loading, error, reload } = useCartProducts()
  return <div className="shell screen">
    <BackLink to="/shop">Continue shopping</BackLink>
    <div className="page-heading"><h1>Your cart</h1><p>{count} {count === 1 ? 'item' : 'items'}</p></div>
    {lines.length === 0
      ? <Empty icon={ShoppingBag} title="Your cart is empty" action="Shop gear" link="/shop">Add gear to your cart to get started.</Empty>
      : <div className="purchase-grid">
        <div>
          {error && <div className="mb-4"><Message>{error.message}</Message><button className="button text-button" onClick={reload}>Try again</button></div>}
          {loading && <Loading label="Checking availability…" />}
          <ul className="cart-list panel">
            {lines.map(({ product, quantity, stock, discontinued }) => <li className="cart-line" key={product._id}>
              <Link to={`/products/${product.slug}`} className="cart-thumb" aria-label={product.name}><Photo src={product.image} alt={product.name} /></Link>
              <div className="cart-item-copy">
                <Link to={`/products/${product.slug}`}>{product.name}</Link>
                <span>{dollars(product.priceCents)} each</span>
                {!loading && quantity > stock && <small className="line-warning">{discontinued ? 'Product is no longer available' : stock ? `Only ${stock} available` : 'Out of stock'}</small>}
              </div>
              <div className="cart-line-actions">
                <Quantity value={quantity} max={Math.min(stock, 99)} onChange={(value) => change(product._id, value, stock)} label={`${product.name} quantity`} />
                <strong>{dollars(product.priceCents * quantity)}</strong>
                <button className="button icon delete-line" aria-label={`Remove ${product.name}`} onClick={() => change(product._id, 0, stock)}><Trash2 size={17} /></button>
              </div>
            </li>)}
          </ul>
        </div>
        <OrderSummary total={total}>
          {valid ? <Link className="button primary w-full" to="/checkout">Go to checkout<ArrowRight size={18} /></Link>
            : <button className="button primary w-full" disabled>{loading ? 'Checking availability…' : 'Go to checkout'}</button>}
        </OrderSummary>
      </div>}
  </div>
}
