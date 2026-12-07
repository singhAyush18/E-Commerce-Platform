import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Compass } from 'lucide-react'
import '@fontsource-variable/manrope'
import './styles.css'
import { Layout } from './components/Layout'
import { Empty } from './components/ui'
import { Admin, AdminOrders, AdminOverview, AdminProducts } from './pages/Admin'
import { Account, AuthForm, Protected } from './pages/Auth'
import { Cart } from './pages/Cart'
import { Catalog } from './pages/Catalog'
import { Checkout } from './pages/Checkout'
import { OrderDetail, Orders } from './pages/Orders'
import { Product } from './pages/Product'
import { AuthProvider } from './state/auth'
import { CartProvider } from './state/cart'

function App() {
  return <BrowserRouter>
    <AuthProvider><CartProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Catalog home />} />
          <Route path="shop" element={<Catalog />} />
          <Route path="products/:slug" element={<Product />} />
          <Route path="cart" element={<Cart />} />
          <Route path="login" element={<AuthForm key="login" />} />
          <Route path="register" element={<AuthForm key="register" register />} />
          <Route element={<Protected />}>
            <Route path="account" element={<Account />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
          </Route>
          <Route element={<Protected admin />}>
            <Route path="admin" element={<Admin />}>
              <Route index element={<AdminOverview />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="orders" element={<AdminOrders />} />
            </Route>
          </Route>
          <Route path="*" element={<div className="shell screen"><Empty icon={Compass} title="Page not found" action="Back to shop" link="/shop" /></div>} />
        </Route>
      </Routes>
    </CartProvider></AuthProvider>
  </BrowserRouter>
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
