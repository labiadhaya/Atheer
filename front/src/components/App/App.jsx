import LandingPage from '../LandingPage/LandingPage.jsx'
import ClientAreaPage from '../ClientAreaPage/ClientAreaPage.jsx'
import LoginPage from '../LoginPage/LoginPage.jsx'
import SignupPage from '../SignupPage/SignupPage.jsx'
import './App.css'

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  let page = <LandingPage />

  if (path === '/login' || window.location.hash === '#connexion') {
    page = <LoginPage />
  } else if (path === '/signup' || window.location.hash === '#inscription') {
    page = <SignupPage />
  } else if (path === '/espace-client') {
    page = <ClientAreaPage />
  }

  return <div className="app-shell">{page}</div>
}

export default App
