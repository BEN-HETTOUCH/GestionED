/**
 * AuthContext.jsx
 * Provides authentication state: user, token, loading, login, logout.
 */
import { createContext, useState, useEffect, useCallback } from 'react'
import { authApi } from '@/api/auth'
import { authStorage } from '@/utils/authStorage'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => authStorage.getToken())
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    authStorage.clearToken()
    setToken(null)
    setUser(null)
  }, [])

  // Fetch current user on mount or token change
  const fetchCurrentUser = useCallback(async () => {
    const currentToken = authStorage.getToken()
    if (!currentToken) {
      setUser(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const res = await authApi.getMe()
      setUser(res.data)
    } catch {
      authStorage.clearToken()
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCurrentUser()

    // Listen to unauthorized event dispatched from Axios interceptor
    const handleUnauthorized = () => {
      logout()
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized)
    }
  }, [fetchCurrentUser, logout])

  const login = async (email, password) => {
    const res = await authApi.login({ email, password })
    const { token: receivedToken, user: receivedUser } = res.data
    authStorage.setToken(receivedToken)
    setToken(receivedToken)
    setUser(receivedUser)
    return res
  }

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    logout,
    refreshUser: fetchCurrentUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
