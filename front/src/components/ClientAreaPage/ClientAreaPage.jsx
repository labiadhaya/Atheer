import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import './ClientAreaPage.css'

function ClientAreaPage() {
  return (
    <AuthLayout
      className="client-area-page"
      kicker="ESPACE CLIENT · DÉMONSTRATION"
      title="Connexion réussie"
      intro="Votre espace client de démonstration est prêt. Aucune authentification réelle n’est encore configurée."
      switchPrompt="Retourner à"
      switchLabel="l’accueil"
      switchHref="/"
    >
      <div className="client-area-actions">
        <a href="/#services">Consulter les services <span aria-hidden="true">→</span></a>
        <a href="/#contact">Demander un devis <span aria-hidden="true">→</span></a>
      </div>
    </AuthLayout>
  )
}

export default ClientAreaPage
