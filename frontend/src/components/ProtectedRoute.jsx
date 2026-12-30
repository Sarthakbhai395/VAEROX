import React from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Navigate, useLocation } from 'react-router-dom'

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {

    const savedUser = localStorage.getItem('user')
    const savedAuthState = localStorage.getItem('isAuthenticated')
    const savedToken = localStorage.getItem('token')

    if (savedUser && savedAuthState === 'true' && savedToken) {

      return <div>Loading...</div>
    }

    return <Navigate to="/login" state={{ from: location, message: 'Please log in to access this page' }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {

    const message = `You don't have permission to access this page. You are logged in as ${user.role}.`

    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin/dashboard" state={{ message }} replace />
      case 'seller':
        return <Navigate to="/seller/dashboard" state={{ message }} replace />
      default:
        return <Navigate to="/user/dashboard" state={{ message }} replace />
    }
  }

  return children
}

export default ProtectedRoute
