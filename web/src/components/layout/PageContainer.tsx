'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useTranslation } from '@/contexts/LanguageContext'
import { speakText } from '@/hooks/useAudio'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useInsidePlatformShell } from './Sidebar'

export function PageContainer({
  title,
  subtitle,
  eyebrow,
  statusLabel,
  backTo,
  backLabel,
  narrow = false,
  listenText,
  children,
}: {
  title?: string
  subtitle?: string
  eyebrow?: string
  statusLabel?: string
  backTo?: string
  backLabel?: string
  narrow?: boolean
  listenText?: string
  children: ReactNode
}) {
  const { language, t } = useTranslation()
  const hasTopbarBack = useInsidePlatformShell()
  const resolvedBackLabel = backLabel ?? t('shell.back')

  return (
    <main id="main-content" className={`screen stack ${narrow ? 'screen-narrow' : ''}`} aria-label={title}>
      {backTo && !hasTopbarBack && (
        <div>
          <Link
            href={backTo}
            className="row muted"
            style={{
              display: 'inline-flex',
              gap: '0.35rem',
              textDecoration: 'none',
              fontSize: '0.875rem',
              fontWeight: 700,
              minHeight: 40,
            }}
          >
            <Icon name="arrow-back" size={18} />
            <span>{resolvedBackLabel}</span>
          </Link>
        </div>
      )}

      {(eyebrow || statusLabel || title || subtitle || listenText) && (
        <header className="stack-sm">
          {(eyebrow || statusLabel) && (
            <div className="row-between">
              {eyebrow && (
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--primary)' }}>
                  {eyebrow}
                </span>
              )}
              {statusLabel && (
                <Badge tone="primary">
                  <Icon name="offline-pin" size={14} />
                  <span>{statusLabel}</span>
                </Badge>
              )}
            </div>
          )}

          {title && (
            <div className="row-between">
              <h1 tabIndex={-1} style={{ margin: 0 }}>
                {title}
              </h1>
              {listenText && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => speakText(listenText, language)}
                  aria-label="Listen to this section"
                >
                  <Icon name="volume" size={16} />
                  <span>{t('shell.listen')}</span>
                </Button>
              )}
            </div>
          )}

          {subtitle && (
            <p className="muted" style={{ maxWidth: '64ch', fontSize: '1.03rem' }}>
              {subtitle}
            </p>
          )}
        </header>
      )}

      {children}
    </main>
  )
}

export const Screen = PageContainer
