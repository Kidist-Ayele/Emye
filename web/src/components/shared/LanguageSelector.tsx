'use client'

import { LANGUAGES } from '@/constants/languages'
import { useLanguage } from '@/contexts/LanguageContext'
import type { Lang } from '@/types/user.types'
import { Icon } from '@/components/ui/Icon'

export function LanguageSelector({ id = 'header-lang-select' }: { id?: string }) {
  const { language, setLanguage } = useLanguage()

  return (
    <div className="lang-picker">
      <span style={{ color: 'var(--on-surface-variant)', display: 'inline-flex' }}>
        <Icon name="globe" size={16} />
      </span>
      <label htmlFor={id} className="visually-hidden">
        Language
      </label>
      <select
        id={id}
        value={language}
        onChange={(e) => setLanguage(e.target.value as Lang)}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </div>
  )
}
