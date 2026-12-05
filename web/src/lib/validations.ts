export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export function sanitizeDigits(value: string, maxLen = 6): string {
  return value.replace(/\D/g, '').slice(0, maxLen)
}

export function isNonEmptyText(value: string): boolean {
  return value.trim().length > 0
}
