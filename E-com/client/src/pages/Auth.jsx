import { useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, ClipboardList, LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import { useAuth } from '../state/auth'
import { Empty, Loading, Message } from '../components/ui'

export function Protected({ admin = false }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading label="Checking your account…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (admin && user.role !== 'admin') return <div className="shell screen">
    <Empty icon={LayoutDashboard} title="Administrator access required" action="My account" link="/account" />
  </div>
  return <Outlet />
}

export function AuthForm({ register = false }) {
  const { user, loading, signIn } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const from = typeof state?.from === 'string' && /^\/(?!\/)/.test(state.from) ? state.from : null

  if (loading) return <Loading label="Checking your account…" />
  if (user) return <Navigate to={from || (user.role === 'admin' ? '/admin' : '/account')} replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget))
      const account = await signIn(register ? 'register' : 'login', body)
      navigate(from || (account.role === 'admin' ? '/admin' : '/account'), { replace: true })
    } catch (problem) {
      setError(problem.message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="auth-screen shell">
    <div className="auth-aside" aria-hidden="true" />
    <section className="auth-panel">
      <span className="empty-icon"><UserRound size={24} /></span>
      <h1>{register ? 'Create an account' : 'Welcome back'}</h1>
      <p>{register ? 'Save your orders and check out with Fieldwork.' : 'Sign in to your Fieldwork account.'}</p>
      <form className="form-grid" onSubmit={submit}>
        {register && <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={80} required /></label>}
        <label>Email address<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        <div className="grid gap-1">
          <label>Password<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'}
            minLength={8} maxLength={72} aria-describedby={register ? 'password-hint' : undefined} required /></label>
          {register && <small className="field-hint" id="password-hint">Use at least 8 characters.</small>}
        </div>
        <Message>{error}</Message>
        <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></button>
      </form>
      <p className="auth-switch">{register ? 'Already have an account?' : 'New to Fieldwork?'}{' '}
        <Link to={register ? '/login' : '/register'} state={state}>{register ? 'Sign in' : 'Create an account'}</Link>
      </p>
    </section>
  </div>
}

export function Account() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function logout() {
    setBusy(true)
    setError('')
    try {
      await signOut()
      navigate('/', { replace: true })
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return <div className="shell screen">
    <div className="page-heading"><h1>My account</h1><p>{user.name} · {user.email}</p></div>
    <div className="panel account-panel">
      <div className="flex flex-wrap gap-3">
        <Link to="/orders" className="button primary"><ClipboardList size={18} />Order history</Link>
        {user.role === 'admin' && <Link to="/admin" className="button secondary"><LayoutDashboard size={18} />Admin dashboard</Link>}
        <button className="button secondary" onClick={logout} disabled={busy}><LogOut size={18} />{busy ? 'Signing out…' : 'Sign out'}</button>
      </div>
      <Message>{error}</Message>
    </div>
  </div>
}
