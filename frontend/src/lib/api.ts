const PRIMARY = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
const FALLBACK = 'http://localhost:4001/api'
const withFallback = async (fn: (base: string) => Promise<Response>) => {
  try {
    const res = await fn(PRIMARY)
    if (res.ok) return res
    try {
      const res2 = await fn(FALLBACK)
      if (res2.ok) return res2
      return res
    } catch {
      return res
    }
  } catch {
    try {
      const res2 = await fn(FALLBACK)
      return res2
    } catch {
      throw new Error('fetch_failed')
    }
  }
}

const getToken = () => localStorage.getItem('token') || ''

export const api = {
  async get(path: string) {
    const res = await withFallback((base) => fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } }))
    if (!res.ok) throw new Error('api_error')
    return res.json()
  },
  async safeGet(path: string) {
    try {
      const res1 = await fetch(`${PRIMARY}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } })
      if (res1.ok) return res1.json()
      try {
        const res2 = await fetch(`${FALLBACK}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } })
        if (res2.ok) return res2.json()
        return null
      } catch {
        return null
      }
    } catch {
      try {
        const res2 = await fetch(`${FALLBACK}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } })
        if (res2.ok) return res2.json()
        return null
      } catch {
        return null
      }
    }
  },
  async post(path: string, body?: Record<string, unknown>) {
    const res = await withFallback((base) => fetch(`${base}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: body ? JSON.stringify(body) : undefined
    }))
    if (!res.ok) throw new Error('api_error')
    return res.json()
  },
  async safePost(path: string, body?: Record<string, unknown>) {
    try {
      const res1 = await fetch(`${PRIMARY}${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: body ? JSON.stringify(body) : undefined
      })
      if (res1.ok) return await res1.json()
      try {
        const res2 = await fetch(`${FALLBACK}${path}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
          body: body ? JSON.stringify(body) : undefined
        })
        if (res2.ok) return await res2.json()
        return null
      } catch { return null }
    } catch { return null }
  },
  async put(path: string, body?: Record<string, unknown>) {
    const res = await withFallback((base) => fetch(`${base}${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: body ? JSON.stringify(body) : undefined
    }))
    if (!res.ok) throw new Error('api_error')
    return res.json()
  }
}

export const oauth = {
  github: () => { window.location.href = `${PRIMARY.replace('/api','')}/auth/github?redirect=${encodeURIComponent(window.location.origin)}` },
  google: () => { window.location.href = `${PRIMARY.replace('/api','')}/auth/google?redirect=${encodeURIComponent(window.location.origin)}` }
}

export const setToken = (t: string) => localStorage.setItem('token', t)
export const clearToken = () => localStorage.removeItem('token')
