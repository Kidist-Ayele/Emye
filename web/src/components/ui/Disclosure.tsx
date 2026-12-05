import type { ReactNode } from 'react'
import { Icon } from './Icon'

/**
 * Expand/collapse section built on native <details>/<summary>: keyboard and
 * screen-reader support come from the browser, and it works without JavaScript.
 */
export function Disclosure({
  summary,
  meta,
  defaultOpen,
  className = '',
  children,
}: {
  summary: ReactNode
  meta?: ReactNode
  defaultOpen?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <details className={`ui-disclosure ${className}`} open={defaultOpen}>
      <summary className="ui-disclosure-summary">
        <span className="ui-disclosure-title">{summary}</span>
        {meta && <span className="ui-disclosure-meta">{meta}</span>}
        <Icon name="chevron-down" size={18} className="ui-disclosure-chevron" />
      </summary>
      <div className="ui-disclosure-body">{children}</div>
    </details>
  )
}
