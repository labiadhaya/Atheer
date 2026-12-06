import { useState } from 'react'
import AuthLayout from '../AuthLayout/AuthLayout.jsx'
import PasswordField from '../PasswordField/PasswordField.jsx'
import { getPasswordError, isValidEmail, normalizeTunisianPhone } from '../../utils/authValidation.js'
import './SignupPage.css'

function SignupPage() {
  const [notice, setNotice] = useState('')
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)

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
      return value ? getPasswordError(value) : 'Veuillez saisir un mot de passe.'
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
      ['firstName', 'lastName', 'email', 'phone', 'password', 'confirmPassword']
        .map((field) => [field, String(formData.get(field) || '')]),
    )
  }

  function handleFieldChange(field) {
    return (event) => {
      const values = getFormValues(event.currentTarget.form)
      values[field] = event.currentTarget.value
      setNotice('')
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

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
    const fields = ['firstName', 'lastName', 'email', 'phone', 'password', 'confirmPassword']
    setTouched(Object.fromEntries(fields.map((field) => [field, true])))
    const values = getFormValues(event.currentTarget)
    const nextErrors = {}

    for (const field of fields) {
      const error = getFieldError(field, values[field], values)
      if (error) nextErrors[field] = error
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setNotice('')
      return
    }

    setNotice('Inscription simulée avec succès. Aucun compte n’est encore enregistré.')
  }

  function visibleError(field) {
    return touched[field] || submitted ? errors[field] : ''
  }

  const firstNameError = visibleError('firstName')
  const lastNameError = visibleError('lastName')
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
        <button className="auth-submit" type="submit">Créer mon compte</button>
        {notice && <p className="auth-notice auth-notice--success" role="status">{notice}</p>}
      </form>
    </AuthLayout>
  )
}

export default SignupPage
