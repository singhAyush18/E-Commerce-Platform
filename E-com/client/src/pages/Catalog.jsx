import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowRight, ChevronDown, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { useResource } from '../api'
import { ProductCard } from '../components/ProductCard'
import { Empty, Loading, Message, Pagination } from '../components/ui'

function Hero() {
  function goToGear() {
    document.getElementById('gear')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    document.getElementById('gear-title')?.focus({ preventScroll: true })
  }
  return <section className="hero" aria-labelledby="hero-title">
    <img className="hero-photo" src="/images/trail-hero.webp" alt="Hiker overlooking a forested mountain valley" fetchPriority="high" />
    <div className="hero-content">
      <p className="hero-eyebrow"><span /> THE OUTDOOR COLLECTION</p>
      <h1 id="hero-title">Go a little<br />further.</h1>
      <p className="hero-copy">Dependable outdoor gear for big days, little escapes, and everything in between.</p>
      <button className="button hero-button" onClick={goToGear}>Shop the collection <ArrowRight size={18} /></button>
    </div>
  </section>
}

function SearchForm({ query, onSearch }) {
  const [value, setValue] = useState(query)
  return <form className="catalog-search" role="search" onSubmit={(event) => {
    event.preventDefault()
    onSearch(value.trim())
  }}>
    <input aria-label="Search products by name" value={value} onChange={(event) => setValue(event.target.value)} maxLength={100} placeholder="Search gear…" />
    {value && <button type="button" aria-label="Clear search" onClick={() => { setValue(''); onSearch('') }}><X size={16} /></button>}
    <button type="submit" aria-label="Search"><Search size={19} strokeWidth={1.8} /></button>
  </form>
}

function PriceFilter({ min, max, onApply }) {
  const [open, setOpen] = useState(false)
  const [range, setRange] = useState({ min, max })
  const [error, setError] = useState('')
  return <div className="price-control">
    <button className="button secondary filter-button" type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
      <SlidersHorizontal size={16} /> Price {(min || max) && <span className="filter-dot" />}
    </button>
    {open && <form className="price-popover" onSubmit={(event) => {
      event.preventDefault()
      if (range.min && range.max && +range.min > +range.max) return setError('Minimum must be less than maximum.')
      onApply(range)
      setError('')
      setOpen(false)
    }}>
      <div className="grid grid-cols-2 gap-3">
        <label>Min ($)<input type="number" min="0" max="10000" step=".01" value={range.min} onChange={(event) => setRange({ ...range, min: event.target.value })} placeholder="0" /></label>
        <label>Max ($)<input type="number" min="0" max="10000" step=".01" value={range.max} onChange={(event) => setRange({ ...range, max: event.target.value })} placeholder="Any" /></label>
      </div>
      <Message>{error}</Message>
      <div className="flex items-center justify-between gap-2">
        <button className="button text-button" type="button" onClick={() => { onApply({ min: '', max: '' }); setOpen(false) }}>Clear</button>
        <button className="button primary small" type="submit">Apply</button>
      </div>
    </form>}
  </div>
}

export function Catalog({ home = false }) {
  const [params, setParams] = useSearchParams()
  const { data: categories, error: categoryError } = useResource('/products/categories')
  const category = params.get('category') || ''
  const query = params.get('q') || ''
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const sort = params.get('sort') || 'featured'

  const filters = new URLSearchParams(params)
  for (const key of ['min', 'max']) {
    const value = filters.get(key)
    if (value !== null) filters.set(key, String(Math.round(Number(value) * 100)))
  }
  const products = useResource(`/products?${filters}`)

  function update(values) {
    const next = new URLSearchParams(params)
    if (!('page' in values)) next.delete('page')
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { preventScrollReset: true })
  }

  return <div className="shell catalog">
    {home ? <Hero /> : <div className="catalog-top"><Link to="/">Home</Link><span>/</span><span>Shop</span></div>}
    <section id="gear" className="gear" aria-labelledby="gear-title">
      <div className="catalog-heading">
        <div>
          {home ? <h2 id="gear-title" tabIndex="-1">Shop gear<span>.</span></h2> : <h1 id="gear-title" tabIndex="-1">Shop gear<span>.</span></h1>}
          <p>Essentials for the trail, the campsite, and the miles between.</p>
        </div>
        <SearchForm key={query} query={query} onSearch={(q) => update({ q })} />
      </div>
      <div className="catalog-controls">
        <div className="categories" aria-label="Categories">
          {['', ...(categories || (category ? [category] : []))].map((name) => (
            <button key={name} type="button" className={category === name ? 'selected' : ''} aria-pressed={category === name}
              onClick={() => update({ category: name })}>{name || 'All gear'}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <PriceFilter key={`${min}-${max}`} min={min} max={max} onApply={update} />
          <label className="sort-control">
            <ArrowDown size={15} />
            <span className="sr-only">Sort products</span>
            <select value={sort} onChange={(event) => update({ sort: event.target.value === 'featured' ? '' : event.target.value })}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
            <ChevronDown size={15} />
          </label>
        </div>
      </div>
      {products.loading && <Loading label="Loading gear…" />}
      {products.error && <div className="grid gap-3 justify-items-start">
        <Message>{products.error.message}</Message><button className="button secondary" onClick={products.reload}>Try again</button>
      </div>}
      {!products.error && categoryError && <Message>{categoryError.message}</Message>}
      {products.data && <>
        <div className="product-count" aria-live="polite">{products.data.total} {products.data.total === 1 ? 'product' : 'products'}{query && ` matching “${query}”`}</div>
        {products.data.items.length > 0
          ? <div className="product-grid">{products.data.items.map((product, index) => <ProductCard key={product._id} product={product} eager={index < 4} />)}</div>
          : <Empty icon={SearchX} title="No gear found">Try a different search or clear your filters.</Empty>}
        {products.data.items.length === 0 && <button className="button secondary mx-auto mt-4" onClick={() => setParams({})}>Clear filters</button>}
        <Pagination data={products.data} onChange={(page) => { update({ page }); document.getElementById('gear')?.scrollIntoView() }} />
      </>}
    </section>
  </div>
}
