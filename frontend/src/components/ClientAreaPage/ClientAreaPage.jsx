import { useEffect, useState } from 'react'
import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import { getMe, logout } from '../../utils/api.js'
import './ClientAreaPage.css'

function ClientAreaPage() {
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getMe()
      .then(setUser)
      .catch((err) => {
        // Token expiré ou invalide : on se déconnecte et on retourne au login
        if (err.status === 401) {
          logout()
          window.location.replace('/login')
          return
        }
        setError(err.message)
      })
  }, [])

  function handleLogout(event) {
    event.preventDefault()
    logout()
    window.location.assign('/login')
  }

  const title = error ? 'Une erreur est survenue' : user ? `Bonjour, ${user.nom}` : 'Chargement…'
  const intro = error || 'Bienvenue dans votre espace client Atheer.'

  return (
    <AuthLayout
      className="client-area-page"
      kicker="ESPACE CLIENT"
      title={title}
      intro={intro}
      switchPrompt="Retourner à"
      switchLabel="l’accueil"
      switchHref="/"
    >
      <div className="client-area-actions">
        <a href="/#services">Consulter les services <span aria-hidden="true">→</span></a>
        <a href="/#contact">Demander un devis <span aria-hidden="true">→</span></a>
        <a href="/login" onClick={handleLogout}>Se déconnecter <span aria-hidden="true">→</span></a>
      </div>
    </AuthLayout>
  )
}

export default ClientAreaPage