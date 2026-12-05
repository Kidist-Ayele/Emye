'use client'

import { useId, type ReactNode } from 'react'

/**
 * Accessible on/off switch (`role="switch"`). Space and Enter toggle it because
 * it is a native <button>. The whole row is labelled and described for screen readers.
 */
export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled,
  icon,
}: {
  label: string
  description?: ReactNode
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  icon?: ReactNode
}) {
  const id = useId()
  const labelId = `${id}-label`
  const descId = description ? `${id}-desc` : undefined

  return (
    <div className="ui-switch-row">
      {icon && <span className="ui-row-icon">{icon}</span>}
      <div className="ui-switch-text">
        <span id={labelId} className="ui-switch-label">
          {label}
        </span>
        {description && (
          <span id={descId} className="ui-switch-desc">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        className="ui-switch"
        onClick={() => onChange(!checked)}
      >
        <span className="ui-switch-thumb" aria-hidden="true" />
        <span className="ui-switch-state" aria-hidden="true">
          {checked ? 'On' : 'Off'}
        </span>
      </button>
    </div>
  )
}
