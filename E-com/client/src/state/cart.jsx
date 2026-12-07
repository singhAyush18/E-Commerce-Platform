import { createContext, useContext, useEffect, useState } from 'react'

const storageKey = 'fieldwork-cart-v1'
const CartContext = createContext()

function savedCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return Array.isArray(stored) ? stored.filter(({ product, quantity } = {}) =>
      product?._id && Number.isInteger(quantity) && quantity > 0 && quantity <= 99) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(savedCart)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items))
    } catch {
      // The cart remains usable when browser storage is unavailable.
    }
  }, [items])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 4500)
    return () => clearTimeout(timer)
  }, [notice])

  function add(product, quantity = 1) {
    const existing = items.find((item) => item.product._id === product._id)
    const next = (existing?.quantity ?? 0) + quantity
    if (next > Math.min(product.stock, 99) || (!existing && items.length >= 50)) {
      setNotice({ message: 'This quantity is unavailable. Review your cart.', error: true })
      return
    }
    setItems(existing
      ? items.map((item) => item === existing ? { product, quantity: next } : item)
      : [...items, { product, quantity }])
    setNotice({ message: `${product.name} added to your cart.` })
  }

  function change(productId, quantity, max) {
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) return
    setItems((current) => quantity === 0
      ? current.filter(({ product }) => product._id !== productId)
      : current.map((item) => item.product._id === productId && (quantity <= max || quantity < item.quantity)
        ? { ...item, quantity } : item))
  }

  function removePurchased(lines) {
    const quantities = new Map(lines.map(({ productId, quantity }) => [productId, quantity]))
    setItems((current) => current.map((item) => ({
      ...item,
      quantity: item.quantity - (quantities.get(item.product._id) || 0),
    })).filter(({ quantity }) => quantity > 0))
  }

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  return <CartContext.Provider value={{ items, count, add, change, removePurchased, notice, setNotice }}>
    {children}
  </CartContext.Provider>
}

export function useCart() {
  return useContext(CartContext)
}
