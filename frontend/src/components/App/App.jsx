import { useEffect } from 'react'
import LandingPage from '../LandingPage/LandingPage.jsx'
import ClientAreaPage from '../ClientAreaPage/ClientAreaPage.jsx'
import LoginPage from '../LoginPage/LoginPage.jsx'
import SignupPage from '../SignupPage/SignupPage.jsx'
import { getToken } from '../../utils/api.js'
import './App.css'

// Espace réservé : sans token, on renvoie vers la page de connexion
function PrivateRoute({ children }) {
  const token = getToken()

  useEffect(() => {
    if (!token) window.location.replace('/login')
  }, [token])

  return token ? children : null
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  let page = <LandingPage />

  if (path === '/login' || window.location.hash === '#connexion') {
    page = <LoginPage />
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