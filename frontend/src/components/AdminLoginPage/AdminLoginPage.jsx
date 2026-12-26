import { useState } from 'react'
import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import PasswordField from '../PasswordField/PasswordField.jsx'
import { adminLogin } from '../../utils/api.js'

function AdminLoginPage() {
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setServerError('')
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') || '').trim().toLowerCase()
    const password = String(formData.get('password') || '')
    const nextEmailError = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? ''
      : 'Veuillez saisir une adresse email valide.'
    const nextPasswordError = password ? '' : 'Veuillez saisir votre mot de passe.'

    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    if (nextEmailError || nextPasswordError) return

    setLoading(true)
    try {
      await adminLogin(email, password)
      window.location.assign('/admin')
    } catch (err) {
      setServerError(err.message)
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      className="admin-login-page"
      kicker="ESPACE SÉCURISÉ"
      title="Connexion administrateur"
      intro="L’administrateur accède à son espace avec l’adresse e-mail et le mot de passe prédéfinis pour son compte."
      switchPrompt="Accès client ?"
      switchLabel="Se connecter"
      switchHref="/login"
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label>
          <span className="auth-field-title">Email administrateur</span>
          <input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="admin@exemple.ma"
            required
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'admin-email-error' : undefined}
            onChange={() => {
              setEmailError('')
              setServerError('')
            }}
          />
          {emailError && <span className="auth-field-error" id="admin-email-error" role="alert">{emailError}</span>}
        </label>
        <PasswordField
          name="password"
          label="Mot de passe"
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          error={passwordError}
          onChange={() => {
            setPasswordError('')
            setServerError('')
          }}
        />
        {serverError && <p className="auth-field-error" role="alert">{serverError}</p>}
        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default AdminLoginPage
