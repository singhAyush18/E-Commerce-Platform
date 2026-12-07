import { useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, ImageOff, Minus, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Message({ children, type = 'error' }) {
  if (!children) return null
  return <p className={`message ${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</p>
}

export function Loading({ label = 'Loading…' }) {
  return <div className="loading" role="status"><span className="spinner" />{label}</div>
}

export function Empty({ icon: Icon, title, children, link = '/shop', action }) {
  return <div className="empty-state">
    {Icon && <span className="empty-icon"><Icon size={25} strokeWidth={1.6} /></span>}
    <h2>{title}</h2>
    {children && <p>{children}</p>}
    {action && <Link className="button primary" to={link}>{action}<ArrowRight size={17} /></Link>}
  </div>
}

export function BackLink({ to, children }) {
  return <Link className="back-link" to={to}><ArrowLeft size={16} />{children}</Link>
}

export function Photo({ src, alt, eager = false }) {
  const [failedSrc, setFailedSrc] = useState(null)
  if (!src || failedSrc === src) return <span className="photo-fallback" role="img" aria-label={`Image unavailable for ${alt}`}><ImageOff size={26} /></span>
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedSrc(src)} />
}

export function Quantity({ value, max, onChange, label, min = 1 }) {
  return <div className="quantity" aria-label={label}>
    <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={15} /></button>
    <output aria-label={label}>{value}</output>
    <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={15} /></button>
  </div>
}

export function Pagination({ data, onChange }) {
  if (!data || data.pages <= 1) return null
  return <nav className="pagination" aria-label="Pagination">
    <button className="button icon" disabled={data.page <= 1} onClick={() => onChange(data.page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
    <span>Page {data.page} of {data.pages}</span>
    <button className="button icon" disabled={data.page >= data.pages} onClick={() => onChange(data.page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
  </nav>
}

export function Status({ status }) {
  return <span className="status-chip" data-status={status}>{status}</span>
}
