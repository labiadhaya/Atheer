import { useState, useEffect } from 'react'
import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import PasswordField from '../PasswordField/PasswordField.jsx'
import { getPasswordError, isValidEmail, normalizeTunisianPhone } from '../../utils/authValidation.js'
import { register, verifyOtp, resendOtp } from '../../utils/api.js'
import './SignupPage.css'

const CLIENT_TYPES = [
  { value: 'lycee', label: 'Lycée' },
  { value: 'college', label: 'Collège' },
  { value: 'ecole_primaire', label: 'École primaire' },
  { value: 'association', label: 'Association' },
  { value: 'administration', label: 'Administration' },
  { value: 'auto_ecole', label: 'Auto-école' },
  { value: 'garderie', label: 'Garderie' },
  { value: 'citoyen', label: 'Citoyen' },
]

const FIELDS = [
  'firstName', 'lastName', 'login', 'clientType',
  'email', 'phone', 'password', 'confirmPassword',
]

function SignupPage() {
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  // Étape de vérification du code
  const [pending, setPending] = useState(null) // { login, email } une fois le compte créé
  const [code, setCode] = useState('')
  const [otpError, setOtpError] = useState('')
  const [otpInfo, setOtpInfo] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  function getFieldError(field, value, values) {
    if (field === 'firstName' || field === 'lastName') {
      const name = value.trim()
      if (!name) return field === 'firstName' ? 'Veuillez saisir votre prénom.' : 'Veuillez saisir votre nom.'
      if (name.length < 2) {
        return field === 'firstName'
          ? 'Le prénom doit contenir au moins 2 caractères.'
          : 'Le nom doit contenir au moins 2 caractères.'
      }
      return ''
    }

    if (field === 'login') {
      const login = value.trim().toLowerCase()
      if (!login) return 'Veuillez choisir un identifiant.'
      if (!/^[a-z0-9._-]{3,30}$/.test(login)) {
        return 'Identifiant invalide : 3 à 30 caractères (lettres, chiffres, point, tiret, underscore).'
      }
      return ''
    }

    if (field === 'clientType') {
      return value ? '' : 'Veuillez choisir votre type de compte.'
    }

    if (field === 'email') {
      if (!value.trim()) return 'Veuillez saisir votre adresse e-mail.'
      if (!isValidEmail(value.trim())) return 'Saisissez une adresse e-mail valide.'
      return ''
    }

    if (field === 'phone') {
      return /^\d{8}$/.test(normalizeTunisianPhone(value))
        ? ''
        : 'Saisissez un numéro tunisien valide de 8 chiffres.'
    }

    if (field === 'password') {
      if (!value) return 'Veuillez saisir un mot de passe.'
      if (value.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.'
      return getPasswordError(value)
    }

    if (field === 'confirmPassword') {
      if (!value) return 'Veuillez confirmer votre mot de passe.'
      if (value !== values.password) return 'Les mots de passe ne correspondent pas.'
    }

    return ''
  }

  function getFormValues(form) {
    const formData = new FormData(form)
    return Object.fromEntries(
      FIELDS.map((field) => [field, String(formData.get(field) || '')]),
    )
  }

  function handleFieldChange(field) {
    return (event) => {
      const values = getFormValues(event.currentTarget.form)
      values[field] = event.currentTarget.value
      setServerError('')
      setErrors((current) => ({
        ...current,
        [field]: getFieldError(field, values[field], values),
        ...(field === 'password'
          ? { confirmPassword: getFieldError('confirmPassword', values.confirmPassword, values) }
          : {}),
      }))
    }
  }

  function handleFieldBlur(field) {
    return (event) => {
      const values = getFormValues(event.currentTarget.form)
      values[field] = event.currentTarget.value
      setTouched((current) => ({ ...current, [field]: true }))
      setErrors((current) => ({
        ...current,
        [field]: getFieldError(field, values[field], values),
        ...(field === 'password'
          ? { confirmPassword: getFieldError('confirmPassword', values.confirmPassword, values) }
          : {}),
      }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    setServerError('')
    setTouched(Object.fromEntries(FIELDS.map((field) => [field, true])))
    const values = getFormValues(event.currentTarget)
    const nextErrors = {}

    for (const field of FIELDS) {
      const error = getFieldError(field, values[field], values)
      if (error) nextErrors[field] = error
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    try {
      const result = await register({
        login: values.login.trim().toLowerCase(),
        password: values.password,
        nom: `${values.firstName.trim()} ${values.lastName.trim()}`,
        clientType: values.clientType,
        email: values.email.trim(),
        telephone: normalizeTunisianPhone(values.phone),
      })
      // Le compte est créé : on passe à l'étape du code reçu par e-mail
      setPending({ login: values.login.trim().toLowerCase(), email: values.email.trim() })
      if (result && result.emailSent === false) {
        setOtpError("L'e-mail n'a pas pu être envoyé. Appuyez sur « Renvoyer le code ».")
        setCooldown(0)
      } else {
        setCooldown(60)
      }
    } catch (err) {
      setServerError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify(event) {
    event.preventDefault()
    setOtpError('')
    setOtpInfo('')
    if (!/^\d{6}$/.test(code)) {
      setOtpError('Saisissez le code à 6 chiffres.')
      return
    }
    setOtpLoading(true)
    try {
      await verifyOtp({ login: pending.login, code })
      setSuccess(true)
    } catch (err) {
      setOtpError(err.message)
    } finally {
      setOtpLoading(false)
    }
  }

  async function handleResend() {
    setOtpError('')
    setOtpInfo('')
    try {
      await resendOtp({ login: pending.login })
      setOtpInfo('Un nouveau code a été envoyé.')
      setCooldown(60)
    } catch (err) {
      setOtpError(err.message)
    }
  }

  function visibleError(field) {
    return touched[field] || submitted ? errors[field] : ''
  }

  const firstNameError = visibleError('firstName')
  const lastNameError = visibleError('lastName')
  const loginError = visibleError('login')
  const clientTypeError = visibleError('clientType')
  const emailError = visibleError('email')
  const phoneError = visibleError('phone')
  const passwordError = visibleError('password')
  const confirmPasswordError = visibleError('confirmPassword')

  return (
    <AuthLayout
      className="signup-page"
      kicker="REJOIGNEZ-NOUS"
      title="Créer un compte"
      intro="Créez votre espace Atheer en quelques étapes."
      switchPrompt="Vous avez déjà un compte ?"
      switchLabel="Se connecter"
      switchHref="/login"
    >
      {success && (
        <div className="auth-notice auth-notice--success" role="status">
          <p>Votre adresse e-mail est vérifiée. Vous pouvez maintenant vous connecter.</p>
          <a href="/login">Aller à la connexion</a>
        </div>
      )}

      {!success && pending && (
        <form className="auth-form" onSubmit={handleVerify} noValidate>
          <p>
            Nous avons envoyé un code à 6 chiffres à <strong>{pending.email}</strong>.
            Il est valable 10 minutes.
          </p>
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
              onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setOtpError('') }}
              aria-invalid={Boolean(otpError)}
            />
          </label>
          {otpError && <p className="auth-field-error" role="alert">{otpError}</p>}
          {otpInfo && <p role="status">{otpInfo}</p>}
          <button className="auth-submit" type="submit" disabled={otpLoading}>
            {otpLoading ? 'Vérification…' : 'Vérifier'}
          </button>
          <button
            type="button"
            className="otp-resend"
            onClick={handleResend}
            disabled={cooldown > 0}
          >
            {cooldown > 0 ? `Renvoyer le code (${cooldown} s)` : 'Renvoyer le code'}
          </button>
        </form>
      )}

      {!success && !pending && (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-name-row">
            <label>
              <span className="auth-field-title">Prénom</span>
              <input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="Votre prénom"
                minLength={2}
                required
                aria-invalid={Boolean(firstNameError)}
                aria-describedby={firstNameError ? 'firstName-error' : undefined}
                onChange={handleFieldChange('firstName')}
                onBlur={handleFieldBlur('firstName')}
              />
              {firstNameError && <span className="auth-field-error" id="firstName-error" role="alert">{firstNameError}</span>}
            </label>
            <label>
              <span className="auth-field-title">Nom</span>
              <input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                placeholder="Votre nom"
                minLength={2}
                required
                aria-invalid={Boolean(lastNameError)}
                aria-describedby={lastNameError ? 'lastName-error' : undefined}
                onChange={handleFieldChange('lastName')}
                onBlur={handleFieldBlur('lastName')}
              />
              {lastNameError && <span className="auth-field-error" id="lastName-error" role="alert">{lastNameError}</span>}
            </label>
          </div>
          <label>
            <span className="auth-field-title">Identifiant</span>
            <input
              id="login"
              name="login"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={30}
              placeholder="Choisissez un identifiant"
              required
              aria-invalid={Boolean(loginError)}
              aria-describedby={loginError ? 'login-error' : undefined}
              onChange={handleFieldChange('login')}
              onBlur={handleFieldBlur('login')}
            />
            {loginError && <span className="auth-field-error" id="login-error" role="alert">{loginError}</span>}
          </label>
          <label>
            <span className="auth-field-title">Type de compte</span>
            <select
              id="clientType"
              name="clientType"
              defaultValue=""
              required
              aria-invalid={Boolean(clientTypeError)}
              aria-describedby={clientTypeError ? 'clientType-error' : undefined}
              onChange={handleFieldChange('clientType')}
              onBlur={handleFieldBlur('clientType')}
            >
              <option value="" disabled>Choisissez votre profil</option>
              {CLIENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
            {clientTypeError && <span className="auth-field-error" id="clientType-error" role="alert">{clientTypeError}</span>}
          </label>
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
          <label>
            <span className="auth-field-title">Numéro de téléphone</span>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel-national"
              inputMode="numeric"
              maxLength={10}
              placeholder="Votre numéro"
              required
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? 'phone-error' : undefined}
              onChange={handleFieldChange('phone')}
              onBlur={handleFieldBlur('phone')}
            />
            {phoneError && <span className="auth-field-error" id="phone-error" role="alert">{phoneError}</span>}
          </label>
          <PasswordField
            name="password"
            label="Mot de passe"
            autoComplete="new-password"
            placeholder="Choisissez un mot de passe"
            error={passwordError}
            onChange={handleFieldChange('password')}
            onBlur={handleFieldBlur('password')}
          />
          <PasswordField
            name="confirmPassword"
            label="Confirmer le mot de passe"
            autoComplete="new-password"
            placeholder="Répétez votre mot de passe"
            error={confirmPasswordError}
            onChange={handleFieldChange('confirmPassword')}
            onBlur={handleFieldBlur('confirmPassword')}
          />
          {serverError && <p className="auth-field-error" role="alert">{serverError}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? 'Création…' : 'Créer mon compte'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}

export default SignupPage