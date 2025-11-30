import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, setToken, clearToken } from '@/lib/api'
import { useSearchParams, useNavigate } from 'react-router-dom'

type User = {
  id: string
  email: string
  username: string
  displayName: string
  avatarUrl?: string
  profile?: any
  platformStats?: Array<{
    platformName: string
    username: string
    problemsSolved: number
    currentRating: number | null
  }>
}

const AuthCtx = createContext<{ user: User | null, loading: boolean, login: (email: string, password: string) => Promise<void>, register: (email: string, password: string, username: string, displayName: string) => Promise<void>, logout: () => void, refresh: () => Promise<void> }>({ user: null, loading: true, login: async () => {}, register: async () => {}, logout: () => {}, refresh: async () => {} })

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const tokenFromQuery = searchParams.get('token') || (() => {
      const h = window.location.hash || ''
      const m = h.match(/token=([^&]+)/)
      return m ? decodeURIComponent(m[1]) : ''
    })()
    const needUsername = (() => {
      const q = searchParams.get('needUsername')
      if (q) return q
      const h = window.location.hash || ''
      return /(?:^|&)needUsername=1(?:&|$)/.test(h.replace(/^#/, '')) ? '1' : ''
    })()
    const go = async () => {
      if (tokenFromQuery) {
        setToken(tokenFromQuery)
        const me = await api.safeGet('/auth/me')
        const uname = me?.user?.username
        if (uname) {
          navigate(`/profile?u=${encodeURIComponent(uname)}${needUsername ? '&needUsername=1' : ''}`, { replace: true })
        } else {
          navigate('/profile', { replace: true })
        }
      }
    }
    go()
  }, [searchParams, navigate])

  useEffect(() => {
    const init = async () => {
      try {
        const data = await api.safeGet('/auth/me')
        setUser(data?.user || null)
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  const login = async (identifier: string, password: string) => {
    const data = await api.post('/auth/login', { identifier, password })
    setToken(data.token)
    setUser(data.user)
  }
  const register = async (email: string, password: string, username: string, displayName: string) => {
    const data = await api.post('/auth/register', { email, password, username, displayName })
    setToken(data.token)
    setUser(data.user)
  }
  const logout = () => { clearToken(); setUser(null) }
  const refresh = async () => {
    const data = await api.safeGet('/auth/me')
    setUser(data?.user || null)
  }

  return (
    <AuthCtx.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
