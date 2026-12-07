import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowRight, ChevronDown, CircleDollarSign, ClipboardList, Package, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { api, dateLabel, dollars, useResource } from '../api'
import { Empty, Loading, Message, Pagination, Photo, Status } from '../components/ui'

export function Admin() {
  return <div className="shell screen">
    <div className="page-heading"><h1>Admin dashboard</h1><p>Manage your Fieldwork store.</p></div>
    <nav aria-label="Administration" className="admin-tabs">
      <NavLink to="/admin" end>Overview</NavLink><NavLink to="/admin/products">Products</NavLink><NavLink to="/admin/orders">Customer orders</NavLink>
    </nav>
    <Outlet />
  </div>
}

export function AdminOverview() {
  const summary = useResource('/admin/summary')
  if (summary.loading) return <Loading label="Loading dashboard…" />
  if (summary.error) return <Message>{summary.error.message}</Message>
  const cards = [
    ['Products', summary.data.products, Package],
    ['Users', summary.data.users, Users],
    ['Placed orders', summary.data.orders, ClipboardList],
    ['Stripe test revenue', dollars(summary.data.revenueCents), CircleDollarSign],
  ]
  return <>
    <div className="stats-grid">{cards.map(([label, value, Icon]) => <div className="panel stat" key={label}>
      <span><Icon size={20} /></span><p>{label}</p><strong>{value}</strong>
    </div>)}</div>
    <div className="admin-shortcuts">
      <Link className="button primary" to="/admin/products">Manage inventory<ArrowRight size={17} /></Link>
      <Link className="button secondary" to="/admin/orders">View customer orders<ArrowRight size={17} /></Link>
    </div>
  </>
}

function ProductForm({ product, onSave, onClose, onConflict, categories }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const { price, ...data } = fields
    const body = {
      ...data,
      priceCents: Math.round(Number(price) * 100),
      stock: Number(data.stock),
      tags: data.tags.split(',').map((tag) => tag.trim().toLowerCase()).filter(Boolean),
    }
    if (product) {
      for (const key of Object.keys(body)) {
        if (JSON.stringify(body[key]) === JSON.stringify(product[key])) delete body[key]
      }
      if (!Object.keys(body).length) {
        setBusy(false)
        return setError('Change at least one field before saving.')
      }
      if (Object.hasOwn(body, 'stock')) body.expectedStock = product.stock
    }
    try {
      await api(product ? `/admin/products/${product._id}` : '/admin/products', { method: product ? 'PATCH' : 'POST', body })
      onSave(product ? 'Product updated.' : 'Product added.')
    } catch (problem) {
      if (problem.code === 'stock_changed') onConflict()
      setError(problem.message)
      setBusy(false)
    }
  }

  return <form className="panel form-grid product-form" id="product-editor" onSubmit={save}>
    <h2>{product ? 'Edit product' : 'Add a product'}</h2>
    <div className="form-row">
      <label>Name<input name="name" defaultValue={product?.name} minLength={2} maxLength={120} required /></label>
      <label>Category<input name="category" list="admin-categories" defaultValue={product?.category} minLength={2} maxLength={60} required /></label>
      <datalist id="admin-categories">{categories?.map((category) => <option value={category} key={category} />)}</datalist>
    </div>
    <div className="form-row">
      <label>Price (USD)<input name="price" type="number" min="1" max="10000" step=".01" defaultValue={product ? (product.priceCents / 100).toFixed(2) : ''} required /></label>
      <label>Stock quantity<input name="stock" type="number" min="0" max="1000000" defaultValue={product?.stock ?? 0} required /></label>
    </div>
    <label>Image URL or local /images/ path<input name="image" defaultValue={product?.image} maxLength={1500} required /></label>
    <label>Tags <small>Separate tags with commas</small><input name="tags" defaultValue={product?.tags.join(', ')} maxLength={656} /></label>
    <label>Description<textarea name="description" rows="4" minLength={10} maxLength={2500} defaultValue={product?.description} required /></label>
    <Message>{error}</Message>
    <div className="flex flex-wrap gap-2">
      <button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
      <button className="button secondary" type="button" onClick={onClose} disabled={busy}>Cancel</button>
    </div>
  </form>
}

export function AdminProducts() {
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(null)
  const products = useResource(`/admin/products?page=${page}&limit=12`)
  const categories = useResource(editor ? '/products/categories' : null)

  function edit(value) {
    setNotice('')
    setError('')
    setEditor(value)
    requestAnimationFrame(() => document.getElementById('product-editor')?.scrollIntoView({ block: 'start' }))
  }

  function refresh(message) {
    setEditor(null)
    setNotice(message)
    products.reload()
    categories.reload()
  }

  async function remove(product) {
    if (!window.confirm(`Remove ${product.name} from the storefront?`)) return
    setError('')
    setNotice('')
    setDeleting(product._id)
    try {
      await api(`/admin/products/${product._id}`, { method: 'DELETE' })
      if (page > 1 && products.data.items.length === 1) setPage(page - 1)
      refresh('Product removed.')
    } catch (problem) {
      setError(problem.message)
    } finally {
      setDeleting(null)
    }
  }

  return <>
    <div className="admin-section-heading"><h2>Inventory</h2><button className="button primary" onClick={() => edit({ kind: 'new' })}><Plus size={18} />Add product</button></div>
    <Message type="success">{notice}</Message><Message>{error || products.error?.message}</Message>
    {editor && <ProductForm key={editor.product?._id || 'new'} product={editor.product} categories={categories.data} onSave={refresh} onClose={() => setEditor(null)} onConflict={products.reload} />}
    {products.loading && <Loading label="Loading inventory…" />}
    {products.data?.items.length === 0 && <Empty icon={Package} title="No products">Use Add product to create an inventory item.</Empty>}
    {products.data?.items.length > 0 && <>
      <div className="panel table-wrap"><table>
        <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
        <tbody>{products.data.items.map((product) => <tr key={product._id}>
          <td><Link to={`/products/${product.slug}`} className="table-product"><span className="table-thumb"><Photo src={product.image} alt={product.name} /></span>{product.name}</Link></td>
          <td>{product.category}</td><td>{dollars(product.priceCents)}</td><td>{product.stock}</td>
          <td><div className="flex gap-2">
            <button className="button icon" onClick={() => edit({ product })} aria-label={`Edit ${product.name}`} title="Edit"><Pencil size={16} /></button>
            <button className="button icon danger" disabled={deleting !== null} onClick={() => remove(product)} aria-label={`Delete ${product.name}`} title="Delete"><Trash2 size={16} /></button>
          </div></td>
        </tr>)}</tbody>
      </table></div>
      <Pagination data={products.data} onChange={setPage} />
    </>}
  </>
}

const nextStatus = { Placed: 'Processing', Processing: 'Shipped', Shipped: 'Delivered' }
const orderStatusOptions = ['Awaiting payment', 'Placed', 'Processing', 'Shipped', 'Delivered', 'Payment expired', 'Payment failed', 'Cancelled']
const paymentLabels = { pending: 'Awaiting Stripe payment', paid: 'Stripe test paid', demo: 'Demo checkout', failed: 'Payment closed' }

function AdminOrder({ order, onUpdated }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const next = nextStatus[order.status]
  const { shipping } = order

  async function update() {
    setBusy(true)
    setError('')
    try {
      await api(`/admin/orders/${order._id}/status`, { method: 'PATCH', body: { status: next } })
      onUpdated(`Order moved to ${next.toLowerCase()}.`)
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return <details className="admin-order panel">
    <summary>
      <div><strong>#{order._id.slice(-8).toUpperCase()}</strong><span>{order.customerEmail}</span></div>
      <span>{dateLabel(order.createdAt)}</span><Status status={order.status} /><strong>{dollars(order.totalCents)}</strong><ChevronDown aria-hidden="true" size={16} />
    </summary>
    <div className="admin-order-content">
      <div><h3>Items</h3><ul>{order.items.map(({ product, name, quantity, priceCents }) => <li key={product}>{name} × {quantity} · {dollars(priceCents * quantity)}</li>)}</ul></div>
      <div><h3>Ship to</h3><address className="shipping-address">{shipping.name}<br />{shipping.address}<br />{shipping.city}, {shipping.region} {shipping.postalCode}<br />{shipping.country}</address></div>
      <div><h3>Payment</h3><p>{paymentLabels[order.paymentStatus]}</p>
        {next && <button className="button primary small mt-3" disabled={busy} onClick={update}>{busy ? 'Updating…' : `Mark as ${next.toLowerCase()}`}</button>}
        <Message>{error}</Message>
      </div>
    </div>
  </details>
}

export function AdminOrders() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [notice, setNotice] = useState('')
  const orders = useResource(`/admin/orders?page=${page}&limit=12${status ? `&status=${encodeURIComponent(status)}` : ''}`)
  return <>
    <div className="admin-section-heading"><h2>Customer orders</h2><label className="inline-label">Status
      <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); setNotice('') }}>
        <option value="">All statuses</option>{orderStatusOptions.map((value) => <option key={value}>{value}</option>)}
      </select>
    </label></div>
    <Message type="success">{notice}</Message><Message>{orders.error?.message}</Message>
    {orders.loading && <Loading label="Loading customer orders…" />}
    {orders.data?.items.length === 0 && <Empty icon={ClipboardList} title="No orders found" />}
    {orders.data?.items.length > 0 && <>
      <div className="grid gap-3">
        {orders.data.items.map((order) => <AdminOrder key={order._id} order={order} onUpdated={(message) => { setNotice(message); orders.reload() }} />)}
      </div>
      <Pagination data={orders.data} onChange={setPage} />
    </>}
  </>
}
