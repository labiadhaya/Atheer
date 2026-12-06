export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)
}

export function normalizeTunisianPhone(phone) {
  return phone.replace(/[\s-]/g, '')
}

export function getPasswordError(password) {
  if (password.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.'
  if (!/[A-Z]/.test(password)) return 'Ajoutez au moins une majuscule.'
  if (!/[a-z]/.test(password)) return 'Ajoutez au moins une minuscule.'
  if (!/[0-9]/.test(password)) return 'Ajoutez au moins un chiffre.'
  if (!/[@#!]/.test(password)) return 'Ajoutez au moins un caractère spécial : @, # ou !.'
  return ''
}
