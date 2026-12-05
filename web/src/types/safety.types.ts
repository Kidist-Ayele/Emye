export type EmergencyContact = {
  label: string
  number: string
  note: string
  confirmed: boolean
}

export type CrisisAlert = {
  id: string
  sessionId?: string
  createdAt: string
  followUpDue: string
}

export type CrisisResult = {
  alert: CrisisAlert
  counsellorOnline: boolean
  session: import('./support.types').Session | null
}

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
