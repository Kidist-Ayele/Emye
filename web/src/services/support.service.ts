import { api, events } from './api'
import type { CounsellorProfile, Message, Session } from '@/types/support.types'
import type { FaithPath } from '@/types/user.types'

// Synthetic demo directory aligned with backend/internal/seed/seed.go
export const COUNSELLOR_DIRECTORY: CounsellorProfile[] = [
  {
    id: 'st-ther-1',
    name: 'Counsellor Selam (demo)',
    roleLabel: 'Verified psychotherapist',
    category: 'therapist',
    languages: ['am', 'en'],
    languageLabels: 'Amharic, English',
    focus: 'Trauma recovery, grounding, sleep & anxiety support',
    availability: 'Available today · 14:00–18:00',
    slots: ['Join live queue now', 'Today · 15:30', 'Tomorrow · 10:00'],
    confidentiality: 'Signed clinical confidentiality agreement. Never shares details with family or authorities.',
  },
  {
    id: 'st-ther-2',
    name: 'Counsellor Hanna (demo)',
    roleLabel: 'Verified trauma counsellor',
    category: 'therapist',
    languages: ['om', 'am', 'en'],
    languageLabels: 'Afaan Oromoo, Amharic, English',
    focus: 'Safety planning, emotional healing, university support',
    availability: 'Available tomorrow · 09:00–13:00',
    slots: ['Join live queue now', 'Tomorrow · 09:30', 'Tomorrow · 11:30'],
    confidentiality: 'Signed clinical confidentiality agreement. Your identity stays anonymous.',
  },
  {
    id: 'st-orth-1',
    name: 'Orthodox Spiritual Support (demo)',
    roleLabel: 'Trained religious leader',
    category: 'religious',
    faithPath: 'orthodox',
    languages: ['am', 'ti', 'en'],
    languageLabels: 'Amharic, Tigrinya, English',
    focus: 'Faith-sensitive spiritual support & referral to clinical care',
    availability: 'Available today · 16:00–19:00',
    slots: ['Join live queue now', 'Today · 16:30'],
    confidentiality: 'Vetted and supervised under psychologist guidance. Refers to medical/clinical care when needed.',
  },
  {
    id: 'st-musl-1',
    name: 'Muslim Spiritual Support (demo)',
    roleLabel: 'Trained religious leader',
    category: 'religious',
    faithPath: 'muslim',
    languages: ['am', 'om', 'en'],
    languageLabels: 'Amharic, Afaan Oromoo, English',
    focus: 'Faith-sensitive spiritual support & compassionate listening',
    availability: 'Available today · 15:00–18:00',
    slots: ['Join live queue now', 'Today · 17:00'],
    confidentiality: 'Vetted and supervised under psychologist guidance. Your privacy is respected.',
  },
  {
    id: 'st-prot-1',
    name: 'Protestant Spiritual Support (demo)',
    roleLabel: 'Trained religious leader',
    category: 'religious',
    faithPath: 'protestant',
    languages: ['am', 'om', 'en'],
    languageLabels: 'Amharic, Afaan Oromoo, English',
    focus: 'Faith-sensitive pastoral support & safe referrals',
    availability: 'Available tomorrow · 10:00–14:00',
    slots: ['Join live queue now', 'Tomorrow · 10:30'],
    confidentiality: 'Vetted and supervised under psychologist guidance.',
  },
  {
    id: 'st-cath-1',
    name: 'Catholic Spiritual Support (demo)',
    roleLabel: 'Trained religious leader',
    category: 'religious',
    faithPath: 'catholic',
    languages: ['am', 'en'],
    languageLabels: 'Amharic, English',
    focus: 'Faith-sensitive spiritual care & referral support',
    availability: 'Available tomorrow · 14:00–17:00',
    slots: ['Join live queue now', 'Tomorrow · 14:30'],
    confidentiality: 'Vetted and supervised under psychologist guidance.',
  },
]

export const supportService = {
  getDirectory(): CounsellorProfile[] {
    return COUNSELLOR_DIRECTORY
  },
  getCounsellor(id: string): CounsellorProfile | undefined {
    return COUNSELLOR_DIRECTORY.find((c) => c.id === id)
  },
  listMySessions(): Promise<Session[]> {
    return api<Session[]>('GET', '/api/sessions/mine')
  },
  createSession(input: {
    counsellorType: 'therapist' | 'religious'
    faithPath: FaithPath
    mode: 'chat' | 'audio'
    nickname?: string
  }): Promise<Session> {
    return api<Session>('POST', '/api/sessions', input)
  },
  getSession(id: string): Promise<Session> {
    return api<Session>('GET', `/api/sessions/${id}`)
  },
  getMessages(id: string): Promise<Message[]> {
    return api<Message[]>('GET', `/api/sessions/${id}/messages`)
  },
  sendMessage(id: string, body: string): Promise<Message> {
    return api<Message>('POST', `/api/sessions/${id}/messages`, { kind: 'text', body })
  },
  closeSession(id: string): Promise<Session> {
    return api<Session>('POST', `/api/sessions/${id}/close`)
  },
  subscribeSession(id: string, onEvent: (type: string, data: unknown) => void) {
    return events(`/api/sessions/${id}/events`, onEvent, ['session.updated', 'message'])
  },
}
