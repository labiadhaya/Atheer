import { useState } from 'react'
import './PasswordField.css'

function PasswordField({ name, label, placeholder, autoComplete, error, onChange, onBlur }) {
  const [visible, setVisible] = useState(false)

  return (
    <label className="auth-password-field">
      <span className="auth-field-title">{label}</span>
      <span className="auth-password-control">
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          onChange={onChange}
          onBlur={onBlur}
        />
        <button
          className="auth-password-toggle"
          type="button"
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {!visible && <path d="m4 4 16 16" />}
          </svg>
        </button>
      </span>
      {error && <span className="auth-field-error" id={`${name}-error`} role="alert">{error}</span>}
    </label>
  )
}

export default PasswordField
