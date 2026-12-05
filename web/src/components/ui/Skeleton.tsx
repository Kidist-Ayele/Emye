/** Decorative loading placeholder. Pair with a visually hidden status message. */
export function Skeleton({
  height = 16,
  width = '100%',
  radius = 8,
  className = '',
}: {
  height?: number | string
  width?: number | string
  radius?: number
  className?: string
}) {
  return (
    <span
      className={`ui-skeleton ${className}`}
      style={{ height, width, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}
