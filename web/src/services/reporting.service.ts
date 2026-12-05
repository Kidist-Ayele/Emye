import { api, publicApi } from './api'
import type { Report, Service } from '@/types/safety.types'

export const reportingService = {
  getServices(): Promise<Service[]> {
    return publicApi<Service[]>('/api/services')
  },
  listMyReports(): Promise<Report[]> {
    return api<Report[]>('GET', '/api/reports/mine')
  },
  createReport(payload: {
    serviceId: string
    shared: Record<string, string>
    contactPreference: 'none' | 'in_app' | 'phone_call'
    consent: { given: boolean; text: string }
  }): Promise<Report> {
    return api<Report>('POST', '/api/reports', payload)
  },
  withdrawReport(id: string): Promise<Report> {
    return api<Report>('POST', `/api/reports/${id}/withdraw`)
  },
}
