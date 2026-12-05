'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import { ROUTES } from '@/constants/routes'
import { secureGet, secureSet } from '@/lib/secure-storage'
import './SafeIncidentReportView.css'

type ReportCategory = 'safety_incident' | 'harassment' | 'app_concern'

type SavedIncidentReport = {
  id: string
  category: ReportCategory
  when: string
  location: string
  details: string
  keepLocalOnly: boolean
  savedAt: string
}

const STORAGE_KEY = 'safe-incident-reports'

const CATEGORIES: { id: ReportCategory; title: string; subtitle: string }[] = [
  { id: 'safety_incident', title: 'Safety incident', subtitle: 'Dates, places & details' },
  { id: 'harassment', title: 'Harassment', subtitle: 'Calls, texts or contact' },
  { id: 'app_concern', title: 'App concern', subtitle: 'Flag unsafe or wrong info' },
]

function CategoryIcon({ id }: { id: ReportCategory }) {
  switch (id) {
    case 'safety_incident':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
          <path d="M14 3v5h5" />
          <path d="M9 13h6M9 17h4" />
        </svg>
      )
    case 'harassment':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M12 7v4M12 14h.01" />
        </svg>
      )
    case 'app_concern':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 21V4" />
          <path d="M5 4h11l-2 4 2 4H5" />
        </svg>
      )
  }
}

function ShieldCheckBadgeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#17382b"
        d="M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.8L12 2.5Z"
      />
      <path
        d="M9 12.2l2 2 4-4.2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ShieldSolidIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.8L12 2.5Z" />
    </svg>
  )
}

export function SafeIncidentReportView() {
  const [category, setCategory] = useState<ReportCategory>('safety_incident')
  const [whenText, setWhenText] = useState('')
  const [locationText, setLocationText] = useState('')
  const [detailsText, setDetailsText] = useState('')
  const [keepLocalOnly, setKeepLocalOnly] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [savedReports, setSavedReports] = useState<SavedIncidentReport[]>([])

  useEffect(() => {
    let active = true
    secureGet<SavedIncidentReport[]>(STORAGE_KEY)
      .then((list) => {
        if (active && Array.isArray(list)) setSavedReports(list)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSavedNotice(false)
    try {
      const entry: SavedIncidentReport = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        category,
        when: whenText.trim(),
        location: locationText.trim(),
        details: detailsText.trim(),
        keepLocalOnly,
        savedAt: new Date().toISOString(),
      }
      const next = [entry, ...savedReports]
      await secureSet(STORAGE_KEY, next)
      setSavedReports(next)
      setWhenText('')
      setLocationText('')
      setDetailsText('')
      setSavedNotice(true)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    const next = savedReports.filter((r) => r.id !== id)
    await secureSet(STORAGE_KEY, next).catch(() => undefined)
    setSavedReports(next)
  }

  return (
    <main id="main-content" className="safe-report-page" aria-label="Safe Incident Report">
      <div className="safe-report-grid">
        <div>
          <p className="safe-report-eyebrow">Confidential documentation · Your pace</p>
          <h1 className="safe-report-title" tabIndex={-1}>
            Safe Incident Report
          </h1>
          <p className="safe-report-subtitle">
            Record what happened in your own words. Nothing is shared or sent anywhere without your explicit choice.
          </p>

          <form className="safe-report-card" onSubmit={handleSave}>
            <div>
              <span className="safe-report-section-label">What would you like to document?</span>
              <div className="safe-report-types" role="radiogroup" aria-label="What would you like to document?">
                {CATEGORIES.map((item) => {
                  const selected = category === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`safe-report-type-btn ${selected ? 'is-selected' : ''}`}
                      onClick={() => setCategory(item.id)}
                    >
                      <span className="safe-report-type-icon">
                        <CategoryIcon id={item.id} />
                      </span>
                      <span className="safe-report-type-title">{item.title}</span>
                      <span className="safe-report-type-sub">{item.subtitle}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="safe-report-row-2">
              <div className="safe-report-field">
                <label className="safe-report-label" htmlFor="report-when">
                  When did this happen? (Optional)
                </label>
                <input
                  id="report-when"
                  type="text"
                  className="safe-report-input"
                  placeholder="e.g., Yesterday evening, or Oct 20"
                  value={whenText}
                  onChange={(e) => setWhenText(e.target.value)}
                />
              </div>

              <div className="safe-report-field">
                <label className="safe-report-label" htmlFor="report-location">
                  Context or location (Optional)
                </label>
                <input
                  id="report-location"
                  type="text"
                  className="safe-report-input"
                  placeholder="e.g., Home, workplace, phone message"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                />
              </div>
            </div>

            <div className="safe-report-field">
              <label className="safe-report-label" htmlFor="report-details">
                What happened? (Optional)
              </label>
              <textarea
                id="report-details"
                className="safe-report-textarea"
                placeholder="Write in your own words, or leave blank for now. You can edit or delete this anytime..."
                value={detailsText}
                onChange={(e) => setDetailsText(e.target.value)}
              />
            </div>

            <label
              className={`safe-report-encrypt-box ${keepLocalOnly ? 'is-checked' : ''}`}
              htmlFor="report-encrypt-only"
            >
              <input
                id="report-encrypt-only"
                type="checkbox"
                className="safe-report-checkbox"
                checked={keepLocalOnly}
                onChange={(e) => setKeepLocalOnly(e.target.checked)}
              />
              <span>
                <span className="safe-report-encrypt-title">Keep encrypted on this device only</span>
                <span className="safe-report-encrypt-sub">Zero automatic uploads or notifications to anyone</span>
              </span>
            </label>

            {savedNotice && (
              <div className="safe-report-status" role="status">
                <span>Report saved privately and encrypted on this device.</span>
                <Link href={ROUTES.REPORTING_FORM} style={{ color: 'inherit', textDecoration: 'underline' }}>
                  Optional referral options →
                </Link>
              </div>
            )}

            <div className="safe-report-actions">
              <button type="submit" className="safe-report-primary-btn" disabled={saving}>
                {saving ? 'Saving…' : 'Save Report Privately'}
              </button>

              <Link href={ROUTES.SUPPORT} className="safe-report-secondary-btn">
                Talk to a Counsellor First
              </Link>
            </div>
          </form>

          {savedReports.length > 0 && (
            <section className="safe-report-saved" aria-label="Saved private reports">
              <h2 className="safe-report-saved-title">Your saved private notes ({savedReports.length})</h2>
              {savedReports.map((item) => {
                const catLabel = CATEGORIES.find((c) => c.id === item.category)?.title ?? 'Report'
                return (
                  <article key={item.id} className="safe-report-saved-item">
                    <div className="safe-report-saved-head">
                      <span className="safe-report-saved-badge">{catLabel}</span>
                      <button
                        type="button"
                        className="safe-report-delete-btn"
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                    {(item.when || item.location) && (
                      <p style={{ margin: 0, fontSize: '0.8125rem', color: '#4e534e' }}>
                        {[item.when, item.location].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {item.details && (
                      <p style={{ margin: 0, fontSize: '0.875rem', color: '#1b201c', lineHeight: 1.45 }}>
                        {item.details}
                      </p>
                    )}
                  </article>
                )
              })}
            </section>
          )}
        </div>

        <aside className="safe-report-rail" aria-label="Safety and control information">
          <div className="safe-report-control-card">
            <div className="safe-report-control-icon">
              <ShieldCheckBadgeIcon />
            </div>
            <h2 className="safe-report-rail-title">You are in control</h2>
            <p className="safe-report-rail-text">
              ኀላዊ never contacts police, family, or authorities automatically. Your notes stay private until you choose to share them.
            </p>
          </div>

          <div className="safe-report-help-card">
            <h2 className="safe-report-rail-title">Need immediate help?</h2>
            <p className="safe-report-help-text">
              If you are in danger right now, reach a trusted person or call a confidential helpline.
            </p>
            <Link href={ROUTES.SAFETY} className="safe-report-emergency-btn">
              <ShieldSolidIcon />
              <span>Emergency Help</span>
            </Link>
          </div>
        </aside>
      </div>
    </main>
  )
}
