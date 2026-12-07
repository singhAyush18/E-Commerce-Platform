import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CreditCard, LockKeyhole, ShoppingBag } from 'lucide-react'
import { api, dollars, useResource } from '../api'
import { BackLink, Empty, Loading, Message } from '../components/ui'
import { useCart } from '../state/cart'
import { useAuth } from '../state/auth'
import { OrderSummary, useCartProducts } from './Cart'

export function rememberCheckout(order, items) {
  try {
    sessionStorage.setItem(`fieldwork-order-${order._id}`, JSON.stringify(items))
  } catch {
    // The order can still be completed without a local cart receipt.
  }
}

export function Checkout() {
  const { user } = useAuth()
  const { removePurchased } = useCart()
  const navigate = useNavigate()
  const cart = useCartProducts()
  const payment = useResource('/orders/mode')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const attempt = useRef(null)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const shipping = Object.fromEntries(new FormData(event.currentTarget))
    const items = cart.lines.map(({ product, quantity }) => ({ productId: product._id, quantity }))
    const signature = JSON.stringify({ shipping, items })
    if (attempt.current?.signature !== signature) attempt.current = { signature, id: crypto.randomUUID() }
    try {
      const { order, checkoutUrl } = await api('/orders', {
        method: 'POST', body: { requestId: attempt.current.id, shipping, items },
      })
      if (checkoutUrl) {
        rememberCheckout(order, items)
        window.location.assign(checkoutUrl)
        return
      }
      if (order.paymentStatus === 'demo' || order.paymentStatus === 'paid') removePurchased(items)
      navigate(`/orders/${order._id}`, { replace: true })
    } catch (problem) {
      if (problem.code === 'checkout_ended') attempt.current = null
      setError(problem.message)
      setBusy(false)
    }
  }

  if (!cart.lines.length) return <div className="shell screen">
    <Empty icon={ShoppingBag} title="Your cart is empty" action="Shop gear" link="/shop" />
  </div>

  return <div className="shell screen">
    <BackLink to="/cart">Back to cart</BackLink>
    <div className="page-heading"><h1>Checkout</h1><p>Enter the address for your order.</p></div>
    <div className="purchase-grid">
      <div className="panel checkout-panel">
        <form onSubmit={submit} className="form-grid">
          <h2>Shipping address</h2>
          <label>Full name<input name="name" autoComplete="shipping name" defaultValue={user.name} minLength={2} maxLength={100} required /></label>
          <label>Street address<input name="address" autoComplete="shipping street-address" minLength={2} maxLength={200} required /></label>
          <div className="form-row">
            <label>City<input name="city" autoComplete="shipping address-level2" minLength={2} maxLength={80} required /></label>
            <label>State or province<input name="region" autoComplete="shipping address-level1" maxLength={80} required /></label>
          </div>
          <div className="form-row">
            <label>Postal code<input name="postalCode" autoComplete="shipping postal-code" maxLength={24} required /></label>
            <label>Country<input name="country" autoComplete="shipping country-name" minLength={2} maxLength={80} required /></label>
          </div>
          <div className="payment-mode">
            <CreditCard size={22} />
            <div>
              <strong>{payment.data?.mode === 'demo' ? 'Demo checkout' : payment.data?.mode === 'stripe' ? 'Stripe test checkout' : 'Payment'}</strong>
              <p>{payment.data?.mode === 'demo' ? 'Place a sample order without entering payment details.' : payment.data?.mode === 'stripe' ? 'Continue to Stripe to pay with a test card.' : 'Checking available payment options.'}</p>
            </div>
          </div>
          {(cart.loading || payment.loading) && <Loading label="Preparing checkout…" />}
          {cart.error && <Message>{cart.error.message} <Link to="/cart">Return to cart</Link></Message>}
          {payment.error && <div><Message>{payment.error.message}</Message><button className="button text-button" type="button" onClick={payment.reload}>Try again</button></div>}
          {!cart.valid && !cart.loading && !cart.error && <Message>Some quantities have changed. <Link to="/cart">Review your cart</Link>.</Message>}
          <Message>{error}</Message>
          <button className="button primary" disabled={busy || !cart.valid || !payment.data}>
            {busy ? 'Submitting…' : payment.data?.mode === 'demo' ? 'Place demo order' : 'Continue to Stripe'}<ArrowRight size={18} />
          </button>
        </form>
      </div>
      <OrderSummary total={cart.total}>
        <ul className="checkout-items">
          {cart.lines.map(({ product, quantity }) => <li key={product._id}>
            <span>{product.name} × {quantity}</span><strong>{dollars(product.priceCents * quantity)}</strong>
          </li>)}
        </ul>
        <p className="summary-note"><LockKeyhole size={14} />{payment.data?.mode === 'demo' ? 'No payment will be collected' : 'Payments are handled by Stripe in test mode'}</p>
      </OrderSummary>
    </div>
  </div>
}
