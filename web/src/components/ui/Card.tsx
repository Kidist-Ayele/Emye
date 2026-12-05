import Link from 'next/link'
import type { ReactNode } from 'react'

export function Card({
  to,
  href,
  soft,
  selected,
  className = '',
  children,
  label,
}: {
  to?: string
  href?: string
  soft?: boolean
  selected?: boolean
  className?: string
  children: ReactNode
  label?: string
}) {
  const target = href ?? to
  const cls = ['card', soft ? 'soft' : '', selected ? 'selected' : '', className].filter(Boolean).join(' ')
  if (target) {
    return (
      <Link className={cls} href={target} aria-label={label}>
        {children}
      </Link>
    )
  }
  return (
    <article className={cls} aria-label={label}>
      {children}
    </article>
  )
}
