import type { Lang } from '@/types/user.types'

export const LANGUAGES: { code: Lang; label: string; shortLabel: string; ttsLang: string }[] = [
  { code: 'am', label: 'አማርኛ', shortLabel: 'አማ', ttsLang: 'am-ET' },
  { code: 'en', label: 'English', shortLabel: 'EN', ttsLang: 'en-US' },
  { code: 'om', label: 'Afaan Oromoo', shortLabel: 'OM', ttsLang: 'om-ET' },
  { code: 'ti', label: 'ትግርኛ', shortLabel: 'ትግ', ttsLang: 'ti-ET' },
]

export function getTtsLang(code: Lang): string {
  return LANGUAGES.find((l) => l.code === code)?.ttsLang ?? 'en-US'
}
