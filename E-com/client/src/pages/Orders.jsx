import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ClipboardList } from 'lucide-react'
import { api, dateLabel, dollars, useResource } from '../api'
import { BackLink, Empty, Loading, Message, Pagination, Photo, Status } from '../components/ui'
import { useCart } from '../state/cart'

export function Orders() {
  const [page, setPage] = useState(1)
  const orders = useResource(`/orders?page=${page}&limit=12`)
  return <div className="shell screen">
    <BackLink to="/account">My account</BackLink>
    <div className="page-heading"><h1>Order history</h1></div>
    {orders.loading && <Loading label="Loading orders…" />}
    {orders.error && <Message>{orders.error.message}</Message>}
    {orders.data?.items.length === 0 && <Empty icon={ClipboardList} title="No orders yet" action="Shop gear" link="/shop">Your orders will appear here after checkout.</Empty>}
    {orders.data?.items.length > 0 && <>
      <ul className="panel order-list">
        {orders.data.items.map((order) => <li key={order._id}><Link to={`/orders/${order._id}`}>
          <div><strong>Order #{order._id.slice(-8).toUpperCase()}</strong><span>{dateLabel(order.createdAt)}</span></div>
          <Status status={order.status} /><strong>{dollars(order.totalCents)}</strong><ArrowRight size={17} />
        </Link></li>)}
      </ul>
      <Pagination data={orders.data} onChange={setPage} />
    </>}
  </div>
}

function OrderContent({ order, reload, wasCancelled }) {
  const { removePurchased } = useCart()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { _id, paymentStatus, shipping } = order

  useEffect(() => {
    if (paymentStatus !== 'paid' && paymentStatus !== 'failed') return
    try {
      const key = `fieldwork-order-${_id}`
      const receipt = sessionStorage.getItem(key)
      if (!receipt) return
      sessionStorage.removeItem(key)
      if (paymentStatus === 'paid') removePurchased(JSON.parse(receipt))
    } catch {
      // The server order remains available even when browser storage is unavailable.
    }
  }, [_id, paymentStatus, removePurchased])

  async function changePayment(action) {
    setBusy(true)
    setError('')
    try {
      const result = await api(`/orders/${_id}/${action}`, { method: 'POST' })
      if (result.checkoutUrl) window.location.assign(result.checkoutUrl)
      else reload()
    } catch (problem) {
      setError(problem.message)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <div className="page-heading order-heading">
      <div><h1>Order #{_id.slice(-8).toUpperCase()}</h1><p>{dateLabel(order.createdAt)}</p></div>
      <Status status={order.status} />
    </div>
    {paymentStatus === 'demo' && <Message type="success">Demo order placed successfully. No payment was collected.</Message>}
    {paymentStatus === 'paid' && <Message type="success">Stripe test payment verified.</Message>}
    {paymentStatus === 'pending' && <div className="mb-5">
      <Message type="info">{wasCancelled ? 'You left Stripe Checkout. You can resume or cancel your reservation.' : 'Your payment is pending. Complete checkout or refresh the payment status.'}</Message>
      <Message>{error}</Message>
      <div className="flex flex-wrap gap-2">
        <button className="button primary small" disabled={busy} onClick={() => changePayment('resume')}>Continue to Stripe</button>
        <button className="button secondary small" disabled={busy} onClick={reload}>Refresh status</button>
        <button className="button secondary small" disabled={busy} onClick={() => changePayment('cancel')}>Cancel checkout</button>
      </div>
    </div>}
    {paymentStatus === 'failed' && <Message type="info">This checkout has ended. You can start a new order from your cart.</Message>}
    <div className="purchase-grid order-grid">
      <div className="panel">
        <h2>Items</h2>
        <ul className="cart-list order-items">
          {order.items.map((item) => <li className="cart-line" key={item.product}>
            <div className="cart-thumb"><Photo src={item.image} alt={item.name} /></div>
            <div className="cart-item-copy"><strong>{item.name}</strong><span>{dollars(item.priceCents)} × {item.quantity}</span></div>
            <strong>{dollars(item.priceCents * item.quantity)}</strong>
          </li>)}
        </ul>
        <div className="order-total"><strong>Total</strong><strong>{dollars(order.totalCents)}</strong></div>
      </div>
      <aside className="panel">
        <h2>Shipping address</h2>
        <address className="shipping-address">{shipping.name}<br />{shipping.address}<br />{shipping.city}, {shipping.region} {shipping.postalCode}<br />{shipping.country}</address>
      </aside>
    </div>
  </>
}

export function OrderDetail() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const sessionId = params.get('session_id')
  const endpoint = `/orders/${encodeURIComponent(id)}`
  const order = useResource(sessionId ? `${endpoint}?session_id=${encodeURIComponent(sessionId)}` : endpoint)

  return <div className="shell screen">
    <BackLink to="/orders">Order history</BackLink>
    {order.loading && <Loading label="Loading your order…" />}
    {order.error && <div className="mt-5">
      <Message>{order.error.message}</Message><div className="flex flex-wrap gap-2">
        <button className="button secondary" onClick={order.reload}>Try again</button>
        {sessionId && <button className="button secondary" onClick={() => setParams({}, { replace: true })}>View saved order</button>}
      </div>
    </div>}
    {order.data && <OrderContent order={order.data} reload={order.reload} wasCancelled={params.has('cancelled')} />}
  </div>
}
