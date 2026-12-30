import React, { createContext, useState, useContext, useEffect } from 'react'
import { safeStorage, sanitizeObject, resetRateLimit } from '../utils/security'

const AuthContext = createContext()

const isJwtExpired = (token) => {
  if (!token || typeof token !== 'string') return true
  const parts = token.split('.')
  if (parts.length !== 3) return true
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64))
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      return true
    }
    return false
  } catch {
    return true
  }
}

const getInitialAuthState = () => {
  try {
    const savedUser = safeStorage.getItem('user')
    const savedAuthState = localStorage.getItem('isAuthenticated')
    const savedToken = localStorage.getItem('token')

    if (savedUser && savedAuthState === 'true' && savedToken && !isJwtExpired(savedToken)) {
      return {
        user: sanitizeObject(savedUser),
        isAuthenticated: true,
      }
    }

    if (savedToken || savedUser || savedAuthState) {
      safeStorage.removeItem('user')
      localStorage.removeItem('isAuthenticated')
      localStorage.removeItem('token')
    }
  } catch (e) {
    console.error('Error parsing saved user data:', e)
    safeStorage.removeItem('user')
    localStorage.removeItem('isAuthenticated')
    localStorage.removeItem('token')
  }
  return { user: null, isAuthenticated: false }
}

export const AuthProvider = ({ children }) => {
  const initialAuth = getInitialAuthState()
  const [user, setUser] = useState(initialAuth.user)
  const [isAuthenticated, setIsAuthenticated] = useState(initialAuth.isAuthenticated)

  // Listen for centralized 401 token expiration events
  useEffect(() => {
    const handleAuthExpired = () => {
      setUser(null)
      setIsAuthenticated(false)
    }
    window.addEventListener('vaerox_auth_expired', handleAuthExpired)
    return () => window.removeEventListener('vaerox_auth_expired', handleAuthExpired)
  }, [])

  const login = (userData, token) => {
    const cleanUser = sanitizeObject(userData)
    setUser(cleanUser)
    setIsAuthenticated(true)
    resetRateLimit('login_attempt')
    
    // Save to localStorage safely
    safeStorage.setItem('user', cleanUser)
    localStorage.setItem('isAuthenticated', 'true')
    localStorage.setItem('token', token)
  }

  const logout = () => {
    setUser(null)
    setIsAuthenticated(false)
    // Remove from localStorage
    safeStorage.removeItem('user')
    localStorage.removeItem('isAuthenticated')
    localStorage.removeItem('token')
  }

  // Function to check if user is authenticated
  const checkAuthStatus = () => {
    const savedUser = localStorage.getItem('user')
    const savedAuthState = localStorage.getItem('isAuthenticated')
    const savedToken = localStorage.getItem('token')
    
    return savedUser && savedAuthState === 'true' && savedToken
  }

  const value = {
    user,
    isAuthenticated,
    login,
    logout,
    checkAuthStatus
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  return useContext(AuthContext)
}
