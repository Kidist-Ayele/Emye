'use client'

import Link from 'next/link'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
}

function variantClass(variant: ButtonVariant): string {
  return variant === 'primary' ? '' : variant
}

function sizeClass(size: ButtonSize): string {
  return size === 'md' ? '' : size
}

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  type = 'button',
  className = '',
  ...rest
}: ButtonProps) {
  const classes = ['btn', variantClass(variant), sizeClass(size), block ? 'block' : '', className]
    .filter(Boolean)
    .join(' ')
  return <button type={type} className={classes} {...rest} />
}

export function LinkButton({
  to,
  href,
  variant = 'primary',
  size = 'md',
  block,
  className = '',
  children,
}: {
  to?: string
  href?: string
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  className?: string
  children: ReactNode
}) {
  const target = href ?? to ?? '/'
  const classes = ['btn', variantClass(variant), sizeClass(size), block ? 'block' : '', className]
    .filter(Boolean)
    .join(' ')
  return (
    <Link className={classes} href={target}>
      {children}
    </Link>
  )
}
