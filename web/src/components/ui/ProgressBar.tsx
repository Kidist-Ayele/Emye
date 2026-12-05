export function ProgressBar({ value, max = 100, label }: { value: number; max?: number; label: string }) {
  const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)))
  return (
    <div className="stack-sm" style={{ gap: '0.35rem' }}>
      <div className="row-between" style={{ fontSize: '0.8125rem' }}>
        <span className="muted">{label}</span>
        <span className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
          {pct}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{
          height: 8,
          width: '100%',
          borderRadius: 'var(--radius-pill)',
          background: 'var(--surface-container)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: 'var(--primary)',
            borderRadius: 'var(--radius-pill)',
            transition: 'width 200ms ease',
          }}
        />
      </div>
    </div>
  )
}
