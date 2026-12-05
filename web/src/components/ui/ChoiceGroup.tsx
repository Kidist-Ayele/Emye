'use client'

import { useId, type ReactNode } from 'react'

export type Choice<T extends string> = {
  value: T
  label: string
  hint?: string
  preview?: ReactNode
}

/**
 * Single-choice group built on native radio inputs, so arrow-key navigation,
 * form semantics and screen-reader announcements work without extra code.
 */
export function ChoiceGroup<T extends string>({
  legend,
  description,
  options,
  value,
  onChange,
  name,
  icon,
}: {
  legend: string
  description?: string
  options: Choice<T>[]
  value: T
  onChange: (next: T) => void
  name?: string
  icon?: ReactNode
}) {
  const id = useId()
  const groupName = name ?? id
  const descId = description ? `${id}-desc` : undefined

  return (
    <fieldset className="ui-choice" aria-describedby={descId}>
      <legend className="ui-choice-legend">
        {icon && <span className="ui-row-icon">{icon}</span>}
        <span>{legend}</span>
      </legend>
      {description && (
        <p id={descId} className="ui-choice-desc">
          {description}
        </p>
      )}
      <div className="ui-choice-options">
        {options.map((opt) => (
          <label key={opt.value} className="ui-choice-option">
            <input
              type="radio"
              name={groupName}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
            />
            <span className="ui-choice-body">
              {opt.preview && (
                <span className="ui-choice-preview" aria-hidden="true">
                  {opt.preview}
                </span>
              )}
              <span className="ui-choice-label">{opt.label}</span>
              {opt.hint && <span className="ui-choice-hint">{opt.hint}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
