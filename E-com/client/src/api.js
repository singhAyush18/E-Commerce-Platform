import { useEffect, useState } from 'react'

const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export async function api(path, { body, ...options } = {}) {
  let response
  try {
    response = await fetch(`${base}${path}`, {
      ...options,
      credentials: 'include',
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Could not reach the server. Check your connection and try again.', { cause: error })
  }
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const error = new Error(data?.message || 'The server is unavailable. Please try again.')
    error.status = response.status
    error.code = data?.code
    throw error
  }
  return data
}

export function useResource(path) {
  const [result, setResult] = useState(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api(path, { signal: controller.signal }).then(
      (data) => setResult({ path, version, data }),
      (error) => {
        if (error.name !== 'AbortError') setResult({ path, version, error })
      },
    )
    return () => controller.abort()
  }, [path, version])

  return {
    ...(result?.path === path && result.version === version ? result : { loading: Boolean(path) }),
    reload: () => setVersion((current) => current + 1),
  }
}

export function dollars(cents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
}

export function dateLabel(date) {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(date))
}
