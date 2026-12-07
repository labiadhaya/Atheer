import BrandMark from '../BrandMark/BrandMark.jsx'
import './AuthLayout.css'

function AuthLayout({ className = '', kicker, title, intro, switchPrompt, switchLabel, switchHref, children }) {
  return (
    <div className={`auth-shell ${className}`}>
      <header className="auth-header">
        <a className="brand" href="/" aria-label="Atheer, accueil">
          <BrandMark />
          <span>ATHEER</span>
        </a>
        <a className="auth-back-link" href="/">Retour à l’accueil</a>
      </header>
      <main className="auth-main">
        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-aside">
            <BrandMark className="auth-large-mark" />
            <p className="auth-kicker">VOS IDÉES PRENNENT VIE</p>
            <h2>Bienvenue chez Atheer</h2>
            <p className="auth-aside-copy">
              Impression, création graphique et personnalisation pour tous
              vos documents et supports.
            </p>
            <div className="auth-aside-decoration" aria-hidden="true">A</div>
          </div>
          <div className="auth-form-panel">
            <p className="auth-kicker">{kicker}</p>
            <h1 id="auth-title">{title}</h1>
            <p className="auth-intro">{intro}</p>
            {children}
            <p className="auth-switch">
              {switchPrompt}{' '}
              <a href={switchHref}>{switchLabel}</a>
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}

export default AuthLayout
