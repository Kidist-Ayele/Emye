import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/ui'

export function SettingsSection({
  id,
  icon,
  title,
  description,
  children,
}: {
  id: string
  icon: IconName
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section id={id} className="st-section" aria-labelledby={`${id}-title`}>
      <header className="st-section-head">
        <span className="st-section-icon">
          <Icon name={icon} size={19} />
        </span>
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </header>
      <div className="st-section-body">{children}</div>
    </section>
  )
}

/** A read-only fact about how the app protects you: not a control. */
export function SettingsFact({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <div className="st-fact">
      <span className="ui-row-icon">
        <Icon name={icon} size={17} />
      </span>
      <div>
        <p className="st-fact-title">{title}</p>
        <p className="st-fact-body">{children}</p>
      </div>
    </div>
  )
}
