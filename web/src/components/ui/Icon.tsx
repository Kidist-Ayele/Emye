import type { SVGProps } from 'react'

export type IconName =
  | 'leaf'
  | 'volume'
  | 'stop'
  | 'play'
  | 'lock'
  | 'shield'
  | 'globe'
  | 'menu'
  | 'close'
  | 'arrow-back'
  | 'offline-pin'
  | 'verified'
  | 'phone'
  | 'chat'
  | 'mic'
  | 'alert'
  | 'check'
  | 'calendar'
  | 'journal'
  | 'video'
  | 'clock'

type IconProps = {
  name: IconName
  size?: number
  className?: string
} & Omit<SVGProps<SVGSVGElement>, 'width' | 'height'>

/**
 * Bundled inline SVG icons (zero external icon CDN calls for privacy & offline support).
 * Decorative by default (`aria-hidden="true"`).
 */
export function Icon({ name, size = 20, className = '', ...rest }: IconProps) {
  const common: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    className,
    ...rest,
  }

  switch (name) {
    case 'leaf':
      return (
        <svg {...common} viewBox="0 0 28 28">
          <path d="M14 25C14 25 5 19.5 5 11.5C5 6.8 8.8 3 14 3C19.2 3 23 6.8 23 11.5C23 19.5 14 25 14 25Z" />
          <path d="M14 24V9M14 15L18.5 11.5M14 18.5L9.5 15" />
        </svg>
      )
    case 'volume':
      return (
        <svg {...common}>
          <path d="M11 5L6 9H2v6h4l5 4V5z" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      )
    case 'stop':
      return (
        <svg {...common}>
          <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'play':
      return (
        <svg {...common}>
          <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        </svg>
      )
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" />
        </svg>
      )
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      )
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      )
    case 'arrow-back':
      return (
        <svg {...common}>
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      )
    case 'offline-pin':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" />
          <path d="M8 17h8" />
        </svg>
      )
    case 'verified':
      return (
        <svg {...common}>
          <path d="M12 3l2.4 2.1 3.1-.3.8 3 2.7 1.6-.8 3 .8 3-2.7 1.6-.8 3-3.1-.3L12 21l-2.4-2.1-3.1.3-.8-3-2.7-1.6.8-3-.8-3 2.7-1.6.8-3 3.1.3L12 3z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      )
    case 'phone':
      return (
        <svg {...common}>
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      )
    case 'chat':
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )
    case 'mic':
      return (
        <svg {...common}>
          <rect x="9" y="2" width="6" height="12" rx="3" />
          <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
        </svg>
      )
    case 'alert':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16h.01" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <path d="M5 13l4 4L19 7" />
        </svg>
      )
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      )
    case 'journal':
      return (
        <svg {...common}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      )
    case 'video':
      return (
        <svg {...common}>
          <rect x="2.5" y="6" width="13.5" height="12" rx="2" />
          <path d="M16 10l5-3v10l-5-3z" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      )
  }
}
