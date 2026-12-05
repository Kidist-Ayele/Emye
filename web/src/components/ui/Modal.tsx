'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

/**
 * Native accessible modal dialog using HTML <dialog>.showModal().
 */
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      style={{
        border: '1px solid var(--outline-variant)',
        borderRadius: 'var(--radius-md)',
        padding: '1.5rem',
        maxWidth: '32rem',
        width: 'calc(100vw - 2rem)',
        background: 'var(--surface)',
        color: 'var(--on-surface)',
      }}
    >
      <div className="row-between" style={{ marginBottom: '0.75rem' }}>
        <h2 id={titleId} style={{ margin: 0 }}>
          {title}
        </h2>
        <Button variant="secondary" size="sm" onClick={onClose} aria-label="Close modal">
          <Icon name="close" size={16} />
        </Button>
      </div>
      {children}
    </dialog>
  )
}
