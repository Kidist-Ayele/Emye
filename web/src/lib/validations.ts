export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export function sanitizeDigits(value: string, maxLen = 6): string {
  return value.replace(/\D/g, '').slice(0, maxLen)
}

export function isNonEmptyText(value: string): boolean {
  return value.trim().length > 0
}

export function normalizeNickname(value: string): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, 32)
}

export function isValidNickname(value: string): boolean {
  const clean = normalizeNickname(value)
  return clean.length >= 2 && clean.length <= 32
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value))
}

const NICKNAME_PREFIXES = ['Sunrise', 'Olive', 'River', 'Meadow', 'Star', 'Cedar', 'Dove', 'Lily']

export function suggestSafeNickname(): string {
  const prefix = NICKNAME_PREFIXES[Math.floor(Math.random() * NICKNAME_PREFIXES.length)]
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase()
  return `${prefix}-${suffix}`
}

export function validateProfileIdentity(
  nickname: string,
  email: string,
): {
  nickname: string
  email: string
  errors: { nickname?: string; email?: string }
} {
  const cleanNickname = normalizeNickname(nickname)
  const cleanEmail = normalizeEmail(email)
  const errors: { nickname?: string; email?: string } = {}

  if (!isValidNickname(cleanNickname)) {
    errors.nickname = 'Enter a nickname between 2 and 32 characters.'
  }
  if (!isValidEmail(cleanEmail)) {
    errors.email = 'Enter a valid email address so we can send updates.'
  }

  return { nickname: cleanNickname, email: cleanEmail, errors }
}
