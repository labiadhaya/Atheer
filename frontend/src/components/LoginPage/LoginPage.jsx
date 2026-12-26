import { useState } from 'react'
import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import PasswordField from '../PasswordField/PasswordField.jsx'
import { login } from '../../utils/api.js'
import './LoginPage.css'

function LoginPage() {
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  function getFieldError(field, value) {
    if (field === 'login') {
      return value.trim() ? '' : 'Veuillez saisir votre identifiant.'
    }

    return value ? '' : 'Veuillez saisir votre mot de passe.'
  }

  function handleFieldChange(field) {
    return (event) => {
      setServerError('')
      const error = getFieldError(field, event.currentTarget.value)
      setErrors((current) => ({ ...current, [field]: error }))
    }
  }

  function handleFieldBlur(field) {
    return (event) => {
      setTouched((current) => ({ ...current, [field]: true }))
      const error = getFieldError(field, event.currentTarget.value)
      setErrors((current) => ({ ...current, [field]: error }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    setTouched({ login: true, password: true })
    setServerError('')
    const formData = new FormData(event.currentTarget)
    const loginValue = String(formData.get('login') || '').trim()
    const password = String(formData.get('password') || '')
    const nextErrors = {}

    const loginError = getFieldError('login', loginValue)
    const passwordError = getFieldError('password', password)
    if (loginError) nextErrors.login = loginError
    if (passwordError) nextErrors.password = passwordError

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    try {
      const user = await login(loginValue, password)
      window.location.assign(user.role === 'gerant' ? '/admin' : '/espace-client')
    } catch (err) {
      setServerError(err.message)
      setLoading(false)
    }
  }

  const loginError = errors.login && (touched.login || submitted) ? errors.login : ''
  const passwordError = errors.password && (touched.password || submitted) ? errors.password : ''

  return (
    <AuthLayout
      className="login-page"
      kicker="HEUREUX DE VOUS REVOIR"
      title="Connexion"
      intro="Connectez-vous avec votre identifiant ou votre adresse e-mail."
      switchPrompt="Pas encore de compte ?"
      switchLabel="Créer un compte"
      switchHref="/signup"
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label>
          <span className="auth-field-title">Identifiant ou e-mail</span>
          <input
            id="login"
            name="login"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Votre identifiant ou e-mail"
            required
            aria-invalid={Boolean(loginError)}
            aria-describedby={loginError ? 'login-error' : undefined}
            onChange={handleFieldChange('login')}
            onBlur={handleFieldBlur('login')}
          />
          {loginError && <span className="auth-field-error" id="login-error" role="alert">{loginError}</span>}
        </label>
        <PasswordField
          name="password"
          label="Mot de passe"
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          error={passwordError}
          onChange={handleFieldChange('password')}
          onBlur={handleFieldBlur('password')}
        />
        <a className="auth-forgot-link" href="mailto:contact@atheer.ma?subject=Mot%20de%20passe%20oubli%C3%A9">
          Mot de passe oublié ?
        </a>
        {serverError && <p className="auth-field-error" role="alert">{serverError}</p>}
        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage