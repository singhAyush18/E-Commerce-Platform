import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { CheckCircle2, Mountain, ShoppingBag, UserRound, X } from 'lucide-react'
import { useAuth } from '../state/auth'
import { useCart } from '../state/cart'

export const navigation = [
  ['Shop', '/shop'], ['Packs', '/shop?category=Packs'], ['Camping', '/shop?category=Camping'],
  ['Footwear', '/shop?category=Footwear'], ['Apparel', '/shop?category=Apparel'],
]

export function Brand() {
  return <Link className="brand" to="/" aria-label="Fieldwork Supply home">
    <span className="brand-mark"><Mountain size={23} strokeWidth={2.15} /></span>
    <span>fieldwork<span className="brand-supply"> SUPPLY</span></span>
  </Link>
}

export function Layout() {
  const location = useLocation()
  const { user } = useAuth()
  const { count, notice, setNotice } = useCart()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const account = user ? '/account' : '/login'
  const activeCategory = new URLSearchParams(location.search).get('category')
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="shell header-inner">
        <Brand />
        <nav aria-label="Store" className="header-nav">
          {navigation.map(([name, path]) => {
            const active = location.pathname === '/shop'
              ? (activeCategory || 'Shop') === name
              : location.pathname === '/' && name === 'Shop'
            return <Link key={name} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} to={path}>{name}</Link>
          })}
        </nav>
        <div className="header-actions">
          <NavLink className="header-action" to={account} aria-label={user ? 'My account' : 'Sign in'} title={user ? 'My account' : 'Sign in'}><UserRound size={21} strokeWidth={1.7} /></NavLink>
          <NavLink className="header-action cart-action" to="/cart" aria-label={`Cart, ${count} items`} title="Cart">
            <ShoppingBag size={21} strokeWidth={1.7} /><span>{count}</span>
          </NavLink>
        </div>
      </div>
    </header>
    <main id="main" tabIndex="-1"><Outlet /></main>
    <footer className="site-footer">
      <div className="shell footer-main">
        <Brand />
        <nav aria-label="Footer">
          <Link to="/shop">Shop gear</Link>
          <Link to={account}>{user ? 'My account' : 'Sign in'}</Link>
          <Link to="/orders">Orders</Link>
          {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        </nav>
        <span>© {new Date().getFullYear()} Fieldwork Supply</span>
      </div>
    </footer>
    {notice && <div className="toast" role={notice.error ? 'alert' : 'status'}>
      {!notice.error && <CheckCircle2 size={21} />}
      <span>{notice.message}</span>
      {!notice.error && <Link to="/cart" onClick={() => setNotice(null)}>View cart</Link>}
      <button aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={17} /></button>
    </div>}
  </>
}
