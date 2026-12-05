export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function truncateLine(text: string, max = 90): string {
  const firstLine = text.trim().split('\n')[0] || ''
  return firstLine.length > max ? `${firstLine.slice(0, max)}…` : firstLine
}
