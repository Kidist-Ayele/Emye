import { api, publicApi } from './api'
import type { CrisisResult, EmergencyContact, Service } from '@/types/safety.types'

export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  { label: 'GBV hotline', number: '7711', note: 'Free call', confirmed: false },
  { label: 'GBV hotline', number: '6388', note: 'Free call', confirmed: false },
  { label: 'Police', number: 'TO CONFIRM', note: 'Emergency', confirmed: false },
  { label: 'Nearest one-stop centre', number: 'TO CONFIRM', note: 'Medical care, counselling, legal help', confirmed: false },
]

export const FALLBACK_SERVICES: Service[] = [
  {
    id: 'svc-osc-1',
    name: 'Demo One-Stop Centre (Addis Ababa)',
    kind: 'one_stop_centre',
    city: 'Addis Ababa',
    phone: '000-000-0001',
    hours: 'Open 24 hours',
    description: 'Medical care, counselling, legal and police support in one place. (Synthetic demo record.)',
  },
  {
    id: 'svc-legal-1',
    name: "Demo Women's Legal Aid",
    kind: 'legal_aid',
    city: 'Addis Ababa',
    phone: '000-000-0002',
    hours: 'Mon–Fri 8:30–17:30',
    description: 'Free legal advice and court support. (Synthetic demo record.)',
  },
  {
    id: 'svc-health-1',
    name: 'Demo Campus Clinic',
    kind: 'health',
    city: 'Addis Ababa',
    phone: '000-000-0003',
    hours: 'Mon–Sat 8:00–20:00',
    description: 'Confidential health care for students. (Synthetic demo record.)',
  },
  {
    id: 'svc-shelter-1',
    name: 'Demo Safe House',
    kind: 'shelter',
    city: 'Addis Ababa',
    phone: '000-000-0004',
    hours: 'Open 24 hours',
    description: 'Safe temporary housing. (Synthetic demo record.)',
  },
]

export const safetyService = {
  getEmergencyContacts(): EmergencyContact[] {
    return EMERGENCY_CONTACTS
  },
  getCrisisStatus(): Promise<{ counsellorOnline: boolean }> {
    return publicApi<{ counsellorOnline: boolean }>('/api/crisis/status')
  },
  raiseCrisis(): Promise<CrisisResult> {
    return api<CrisisResult>('POST', '/api/crisis')
  },
  markSafe(alertId: string): Promise<{ ok: boolean }> {
    return api<{ ok: boolean }>('POST', `/api/crisis/${alertId}/safe`)
  },
  getServices(): Promise<Service[]> {
    return publicApi<Service[]>('/api/services')
  },
}
