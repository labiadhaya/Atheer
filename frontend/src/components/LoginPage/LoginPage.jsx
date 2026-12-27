import { useState, useEffect } from 'react'
import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import PasswordField from '../PasswordField/PasswordField.jsx'
import { getPasswordError, isValidEmail } from '../../utils/authValidation.js'
import {
  login,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
} from '../../utils/api.js'
import './LoginPage.css'

// Textes de l'en-tête selon l'étape affichée
const HEADERS = {
  login: {
    kicker: 'HEUREUX DE VOUS REVOIR',
    title: 'Connexion',
    intro: 'Connectez-vous pour retrouver votre espace Atheer.',
  },
  forgot: {
    kicker: 'MOT DE PASSE OUBLIÉ',
    title: 'Réinitialiser le mot de passe',
    intro: "Saisissez l'adresse e-mail de votre compte, nous vous enverrons un code.",
  },
  reset: {
    kicker: 'VÉRIFICATION',
    title: 'Nouveau mot de passe',
    intro: 'Saisissez le code reçu par e-mail et choisissez un nouveau mot de passe.',
  },
  verify: {
    kicker: 'VÉRIFICATION',
    title: 'Vérifiez votre e-mail',
    intro: "Saisissez le code à 6 chiffres envoyé à l'adresse e-mail de votre compte.",
  },
}

function LoginPage() {
  // login | forgot | reset | verify
  const [mode, setMode] = useState('login')

  // Étape de connexion
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  // Étapes mot de passe oublié / vérification
  const [notice, setNotice] = useState('')
  const [info, setInfo] = useState('')
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')
  const [resetEmail, setResetEmail] = useState('')
  const [pendingLogin, setPendingLogin] = useState('')
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  // Change d'étape et efface les messages de l'étape précédente
  function goTo(nextMode) {
    setMode(nextMode)
    setNotice('')
    setInfo('')
    setFormError('')
    setFieldErrors({})
    setServerError('')
    setCode('')
  }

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
    setNotice('')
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
      // Compte créé mais e-mail pas encore vérifié : on ouvre l'étape du code
      if (err.status === 403 && err.data?.needsVerification) {
        setPendingLogin(err.data.login || loginValue.toLowerCase())
        goTo('verify')
      } else {
        setServerError(err.message)
      }
      setLoading(false)
    }
  }

  // --- Mot de passe oublié : étape 1 (e-mail) ---
  async function handleForgot(event) {
    event.preventDefault()
    setFormError('')
    const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase()
    if (!isValidEmail(email)) {
      setFormError('Saisissez une adresse e-mail valide.')
      return
    }
    setBusy(true)
    try {
      await forgotPassword({ email })
      setResetEmail(email)
      goTo('reset')
      setInfo("Si un compte existe avec cette adresse, un code vient d'être envoyé.")
      setCooldown(60)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // --- Mot de passe oublié : étape 2 (code + nouveau mot de passe) ---
  async function handleReset(event) {
    event.preventDefault()
    setFormError('')
    setInfo('')
    setFieldErrors({})
    const formData = new FormData(event.currentTarget)
    const password = String(formData.get('password') || '')
    const confirmPassword = String(formData.get('confirmPassword') || '')

    if (!/^\d{6}$/.test(code)) {
      setFormError('Saisissez le code à 6 chiffres.')
      return
    }
    const passwordError = getPasswordError(password)
    if (passwordError) {
      setFieldErrors({ password: passwordError })
      return
    }
    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'Les mots de passe ne correspondent pas.' })
      return
    }

    setBusy(true)
    try {
      await resetPassword({ email: resetEmail, code, password })
      goTo('login')
      setNotice('Votre mot de passe a été modifié. Connectez-vous avec le nouveau.')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleResendReset() {
    setFormError('')
    setInfo('')
    try {
      await forgotPassword({ email: resetEmail })
      setInfo("Si un compte existe avec cette adresse, un nouveau code vient d'être envoyé.")
      setCooldown(60)
    } catch (err) {
      setFormError(err.message)
    }
  }

  // --- Vérification de l'e-mail (compte pas encore vérifié) ---
  async function handleVerify(event) {
    event.preventDefault()
    setFormError('')
    setInfo('')
    if (!/^\d{6}$/.test(code)) {
      setFormError('Saisissez le code à 6 chiffres.')
      return
    }
    setBusy(true)
    try {
      await verifyOtp({ login: pendingLogin, code })
      goTo('login')
      setNotice('Votre adresse e-mail est vérifiée. Vous pouvez maintenant vous connecter.')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleResendVerify() {
    setFormError('')
    setInfo('')
    try {
      await resendOtp({ login: pendingLogin })
      setInfo('Un nouveau code a été envoyé.')
      setCooldown(60)
    } catch (err) {
      setFormError(err.message)
    }
  }

  const loginError = errors.login && (touched.login || submitted) ? errors.login : ''
  const passwordError = errors.password && (touched.password || submitted) ? errors.password : ''
  const header = HEADERS[mode]

  // Élément JSX (et non un composant) pour que le champ garde le focus à chaque frappe
  const codeField = (
    <label>
      <span className="auth-field-title">Code de vérification</span>
      <input
        className="otp-input"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        value={code}
        onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setFormError('') }}
        aria-invalid={Boolean(formError)}
      />
    </label>
  )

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
      {mode === 'login' && (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {notice && (
            <div className="auth-notice auth-notice--success" role="status">
              <p>{notice}</p>
            </div>
          )}
          <label>
            <span className="auth-field-title">Identifiant</span>
            <input
              id="login"
              name="login"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Votre identifiant"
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
          <button type="button" className="auth-forgot-link" onClick={() => goTo('forgot')}>
            Mot de passe oublié ?
          </button>
          {serverError && <p className="auth-field-error" role="alert">{serverError}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
      )}

      {mode === 'forgot' && (
        <form className="auth-form" onSubmit={handleForgot} noValidate>
          <label>
            <span className="auth-field-title">Adresse e-mail</span>
            <input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nom@exemple.com"
              required
              aria-invalid={Boolean(formError)}
              onChange={() => setFormError('')}
            />
          </label>
          {formError && <p className="auth-field-error" role="alert">{formError}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Envoi…' : 'Envoyer le code'}
          </button>
          <button type="button" className="otp-resend" onClick={() => goTo('login')}>
            Retour à la connexion
          </button>
        </form>
      )}

      {mode === 'reset' && (
        <form className="auth-form" onSubmit={handleReset} noValidate>
          <p>Un code à 6 chiffres a été envoyé à <strong>{resetEmail}</strong> s'il correspond à un compte. Il est valable 10 minutes.</p>
          {codeField}
          <PasswordField
            name="password"
            label="Nouveau mot de passe"
            autoComplete="new-password"
            placeholder="Choisissez un nouveau mot de passe"
            error={fieldErrors.password || ''}
            onChange={() => setFieldErrors((c) => ({ ...c, password: '' }))}
            onBlur={() => {}}
          />
          <PasswordField
            name="confirmPassword"
            label="Confirmer le mot de passe"
            autoComplete="new-password"
            placeholder="Répétez le nouveau mot de passe"
            error={fieldErrors.confirmPassword || ''}
            onChange={() => setFieldErrors((c) => ({ ...c, confirmPassword: '' }))}
            onBlur={() => {}}
          />
          {formError && <p className="auth-field-error" role="alert">{formError}</p>}
          {info && <p role="status">{info}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Modification…' : 'Modifier le mot de passe'}
          </button>
          <button
            type="button"
            className="otp-resend"
            onClick={handleResendReset}
            disabled={cooldown > 0}
          >
            {cooldown > 0 ? `Renvoyer le code (${cooldown} s)` : 'Renvoyer le code'}
          </button>
          <button type="button" className="otp-resend" onClick={() => goTo('login')}>
            Retour à la connexion
          </button>
        </form>
      )}

      {mode === 'verify' && (
        <form className="auth-form" onSubmit={handleVerify} noValidate>
          <p>
            Votre compte existe mais votre adresse e-mail n'est pas encore vérifiée.
            Saisissez le code reçu à l'inscription, ou demandez-en un nouveau.
          </p>
          {codeField}
          {formError && <p className="auth-field-error" role="alert">{formError}</p>}
          {info && <p role="status">{info}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Vérification…' : 'Vérifier'}
          </button>
          <button
            type="button"
            className="otp-resend"
            onClick={handleResendVerify}
            disabled={cooldown > 0}
          >
            {cooldown > 0 ? `Renvoyer le code (${cooldown} s)` : 'Renvoyer le code'}
          </button>
          <button type="button" className="otp-resend" onClick={() => goTo('login')}>
            Retour à la connexion
          </button>
        </form>
      )}
    </AuthLayout>
  )
}

export default LoginPage