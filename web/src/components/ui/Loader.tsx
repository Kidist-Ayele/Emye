export function Loader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="card soft" role="status" aria-live="polite">
      <span className="muted">{label}</span>
    </div>
  )
}
