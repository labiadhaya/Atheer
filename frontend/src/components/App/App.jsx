import { useEffect, useState } from 'react'
import LandingPage from '../LandingPage/LandingPage.jsx'
import ClientAreaPage from '../ClientAreaPage/ClientAreaPage.jsx'
import LoginPage from '../LoginPage/LoginPage.jsx'
import AdminLoginPage from '../AdminLoginPage/AdminLoginPage.jsx'
import AdminAreaPage from '../AdminAreaPage/AdminAreaPage.jsx'
import SignupPage from '../SignupPage/SignupPage.jsx'
import { getAdminStatus, getToken, logout } from '../../utils/api.js'
import './App.css'

// Espace réservé : sans token, on renvoie vers la page de connexion
function PrivateRoute({ children, redirectTo = '/login' }) {
  const token = getToken()

  useEffect(() => {
    if (!token) window.location.replace(redirectTo)
  }, [token, redirectTo])

  return token ? children : null
}

// Route administrateur : vérifie côté serveur que le token appartient bien à un gérant
function AdminRoute({ children }) {
  const token = getToken()
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    if (!token) {
      window.location.replace('/admin/login')
      return
    }
    let active = true
    getAdminStatus()
      .then(() => {
        if (active) setAuthorized(true)
      })
      .catch(() => {
        logout()
        window.location.replace('/admin/login')
      })
    return () => {
      active = false
    }
  }, [token])

  return authorized ? children : null
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  let page = <LandingPage />

  if (path === '/login' || window.location.hash === '#connexion') {
    page = <LoginPage />
  } else if (path === '/admin/login') {
    page = <AdminLoginPage />
  } else if (path === '/admin') {
    page = (
      <AdminRoute>
        <AdminAreaPage />
      </AdminRoute>
    )
  } else if (path === '/signup' || window.location.hash === '#inscription') {
    page = <SignupPage />
  } else if (path === '/espace-client') {
    page = (
      <PrivateRoute>
        <ClientAreaPage />
      </PrivateRoute>
    )
  }

  return <div className="app-shell">{page}</div>
}

export default App