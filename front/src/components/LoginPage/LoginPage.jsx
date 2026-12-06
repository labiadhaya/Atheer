import { useState } from 'react'
import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import PasswordField from '../PasswordField/PasswordField.jsx'
import { isValidEmail } from '../../utils/authValidation.js'
import './LoginPage.css'

function LoginPage() {
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)

  function getFieldError(field, value) {
    if (field === 'email') {
      if (!value.trim()) return 'Veuillez saisir votre adresse e-mail.'
      if (!isValidEmail(value.trim())) return 'Saisissez une adresse e-mail valide.'
      return ''
    }

    return value ? '' : 'Veuillez saisir votre mot de passe.'
  }

  function handleFieldChange(field) {
    return (event) => {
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

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    setTouched({ email: true, password: true })
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') || '').trim()
    const password = String(formData.get('password') || '')
    const nextErrors = {}

    const emailError = getFieldError('email', email)
    const passwordError = getFieldError('password', password)
    if (emailError) nextErrors.email = emailError
    if (passwordError) nextErrors.password = passwordError

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    window.location.assign('/espace-client')
  }

  const emailError = errors.email && (touched.email || submitted) ? errors.email : ''
  const passwordError = errors.password && (touched.password || submitted) ? errors.password : ''

  return (
    <AuthLayout
      className="login-page"
      kicker="HEUREUX DE VOUS REVOIR"
      title="Connexion"
      intro="Connectez-vous pour retrouver votre espace Atheer."
      switchPrompt="Pas encore de compte ?"
      switchLabel="Créer un compte"
      switchHref="/signup"
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label>
          <span className="auth-field-title">Adresse e-mail</span>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nom@exemple.com"
            required
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'email-error' : undefined}
            onChange={handleFieldChange('email')}
            onBlur={handleFieldBlur('email')}
          />
          {emailError && <span className="auth-field-error" id="email-error" role="alert">{emailError}</span>}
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
        <button className="auth-submit" type="submit">Se connecter</button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
