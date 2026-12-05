'use client'

export type TabOption<T extends string> = {
  id: T
  label: string
}

export function Tabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: TabOption<T>[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div role="tablist" aria-label={label} className="tabs-list">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          role="tab"
          aria-selected={value === opt.id}
          className="tab-btn"
          onClick={() => onChange(opt.id)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
