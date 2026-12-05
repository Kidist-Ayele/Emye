// Types that mirror the Go API (backend/internal/platform/store/store.go). See docs/API.md.
// Change both sides together.
export type FaithPath = 'orthodox' | 'muslim' | 'protestant' | 'catholic' | 'neutral'

export type Session = {
  id: string
  nickname: string
  counsellorType: 'therapist' | 'religious'
  faithPath: FaithPath
  mode: 'chat' | 'audio' // no video (team decision, 2 Dec)
  status: 'waiting' | 'active' | 'closed'
  priority: 'normal' | 'crisis'
  staffId?: string
  staffName?: string
  createdAt: string
}

export type Message = {
  id: string
  sessionId: string
  from: 'survivor' | 'staff'
  kind: 'text' | 'signal'
  body: string
  at: string
}

export type CrisisAlert = { id: string; sessionId?: string; createdAt: string; followUpDue: string }
export type CrisisResult = { alert: CrisisAlert; counsellorOnline: boolean; session: Session | null }

export type Service = {
  id: string
  name: string
  kind: 'one_stop_centre' | 'legal_aid' | 'health' | 'police' | 'shelter'
  city: string
  phone: string
  hours: string
  description: string
}

export type Report = {
  id: string
  serviceId: string
  shared: Record<string, string>
  contactPreference: 'none' | 'in_app' | 'phone_call'
  consentText: string
  consentAt: string
  status: 'sent' | 'received' | 'in_progress' | 'closed' | 'withdrawn'
  createdAt: string
  updatedAt: string
}

export type Staff = {
  id: string
  username: string
  role: 'therapist' | 'religious' | 'partner'
  displayName: string
  faithPath?: FaithPath
  serviceId?: string
  online: boolean
}

export type CrisisAlertFull = CrisisAlert & { markedSafeAt?: string; followedUpAt?: string }
