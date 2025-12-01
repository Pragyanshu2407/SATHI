const PRIMARY = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000/api'
const FALLBACKS = ['http://127.0.0.1:4001/api', 'http://127.0.0.1:4002/api', 'http://127.0.0.1:4003/api']

const withFallback = async (fn: (base: string) => Promise<Response>) => {
  // Try primary
  try {
    const res = await fn(PRIMARY)
    if (res.ok) return res
  } catch (e) {
    // ignore
  }

  // Try fallbacks
  for (const base of FALLBACKS) {
    try {
      const res = await fn(base)
      if (res.ok) return res
    } catch (e) {
      // ignore
    }
  }

  // If all failed, try primary again to return the actual error
  try {
    return await fn(PRIMARY)
  } catch (e) {
    throw new Error('fetch_failed')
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
      const res = await withFallback((base) => fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } }))
      if (res.ok) return res.json()
      return null
    } catch {
      return null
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
      const res = await withFallback((base) => fetch(`${base}${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: body ? JSON.stringify(body) : undefined
      }))
      if (res.ok) return await res.json()
      return null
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
  },
  async delete(path: string) {
    const res = await withFallback((base) => fetch(`${base}${path}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` }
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

export const messagingApi = {
  getThreads: () => api.get('/threads'),
  createThread: (recipientId: string, subject: string, content: string, imageUrl?: string, problemId?: string) => api.post('/threads', { recipientId, subject, content, imageUrl, problemId }),
  getThread: (id: string) => api.get(`/threads/${id}`),
  replyThread: (id: string, content: string, imageUrl?: string, problemId?: string) => api.post(`/threads/${id}/reply`, { content, imageUrl, problemId }),
  getChats: () => api.get('/chats'),
  getChatWithUser: (userId: string) => api.get(`/chats/${userId}`),
  sendMessage: (chatId: string, content: string) => api.post(`/chats/${chatId}/messages`, { content }),
  getUnreadCount: () => api.get('/chats/unread-count')
}
