'use client'

import Link from 'next/link'
import { ROUTES } from '@/constants/routes'
import { Logo } from '@/components/shared/Logo'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="footer-grid">
          <div className="stack-sm">
            <Logo compact />
            <p className="muted" style={{ fontSize: '0.875rem', maxWidth: '32ch' }}>
              A calm, private healing and empowerment companion for young Ethiopian women and those who support them.
            </p>
          </div>

          <div>
            <span className="footer-col-title">Support</span>
            <ul className="footer-links">
              <li>
                <Link href={ROUTES.HEALING}>Healing journey</Link>
              </li>
              <li>
                <Link href={ROUTES.JOURNAL}>Private journal</Link>
              </li>
              <li>
                <Link href={ROUTES.SUPPORT}>Counsellors &amp; appointments</Link>
              </li>
            </ul>
          </div>

          <div>
            <span className="footer-col-title">Options &amp; Growth</span>
            <ul className="footer-links">
              <li>
                <Link href={ROUTES.URGENT_CARE}>Urgent medical care</Link>
              </li>
              <li>
                <Link href={ROUTES.REPORTING}>Reporting &amp; referrals</Link>
              </li>
              <li>
                <Link href={ROUTES.COURSES}>Build your future</Link>
              </li>
              <li>
                <Link href={ROUTES.SUPPORTER}>Supporter guide</Link>
              </li>
            </ul>
          </div>

          <div>
            <span className="footer-col-title">Safety &amp; Privacy</span>
            <ul className="footer-links">
              <li>
                <Link href={ROUTES.SAFETY}>Safety &amp; urgent help</Link>
              </li>
              <li>
                <Link href={ROUTES.SETTINGS}>Privacy &amp; voice settings</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-meta">
          <span>PIN-locked &amp; encrypted on this device · Auto-locks after 1 minute in background</span>
          <span>Offline-first PWA · Low-bandwidth ready</span>
        </div>
      </div>
    </footer>
  )
}

export const SiteFooter = Footer
