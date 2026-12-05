import type { DisplayPreferences } from '@/types/user.types'

export const DEFAULT_DISPLAY: DisplayPreferences = {
  textSize: 'default',
  contrast: 'standard',
  motion: 'system',
  underlineLinks: false,
}

export function resolveDisplay(p?: Partial<DisplayPreferences>): DisplayPreferences {
  return { ...DEFAULT_DISPLAY, ...p }
}

/**
 * Reflect preferences as data attributes on <html>; display-preferences.css does the rest.
 * Called with defaults when the app locks, so the decoy screen never shows them.
 */
export function applyDisplay(p: DisplayPreferences): void {
  if (typeof document === 'undefined') return
  const el = document.documentElement
  el.dataset.textSize = p.textSize
  el.dataset.contrast = p.contrast
  el.dataset.motion = p.motion
  el.dataset.links = p.underlineLinks ? 'underline' : 'default'
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  if (document.documentElement.dataset.motion === 'reduce') return true
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
