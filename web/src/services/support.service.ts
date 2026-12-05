import { api, events } from './api'
import type { CounsellorProfile, Message, Session } from '@/types/support.types'
import type { FaithPath } from '@/types/user.types'

// Synthetic demo directory aligned with backend/internal/seed/seed.go
export const COUNSELLOR_DIRECTORY: CounsellorProfile[] = [
  {
    id: 'st-ther-1',
    name: 'Aster Bekele',
    roleLabel: 'Counsellor',
    category: 'therapist',
    avatar: '/images/support/aster-bekele.jpg',
    verified: true,
    languages: ['am', 'en'],
    languageLabels: 'Amharic, English',
    focus: 'Trauma recovery, grounding, sleep & anxiety support',
    areas: 'Trauma, anxiety, healing',
    availability: 'Today, 2–6 PM',
    availableNow: true,
    slots: ['Join live queue now', 'Today · 15:30', 'Tomorrow · 10:00'],
    confidentiality: 'Signed clinical confidentiality agreement. Never shares details with family or authorities.',
  },
  {
    id: 'st-ther-2',
    name: 'Hana Mohammed',
    roleLabel: 'Counsellor',
    category: 'therapist',
    avatar: '/images/support/hana-mohammed.jpg',
    verified: true,
    languages: ['om', 'am'],
    languageLabels: 'Afaan Oromoo, Amharic',
    focus: 'Safety planning, emotional healing, resilience',
    areas: 'Support, resilience',
    availability: 'Tomorrow',
    availableNow: false,
    slots: ['Join live queue now', 'Tomorrow · 09:30', 'Tomorrow · 11:30'],
    confidentiality: 'Signed clinical confidentiality agreement. Your identity stays anonymous.',
  },
  {
    id: 'st-orth-1',
    name: 'Orthodox Spiritual Support',
    roleLabel: 'Religious support',
    category: 'religious',
    faithPath: 'orthodox',
    avatar: '/images/support/orthodox-support.jpg',
    verified: true,
    languages: ['am', 'ti', 'en'],
    languageLabels: 'Amharic, Tigrinya, English',
    focus: 'Faith-sensitive spiritual support & referral to clinical care',
    areas: 'Spiritual care, grounding, referral',
    availability: 'Today, 4–7 PM',
    availableNow: true,
    slots: ['Join live queue now', 'Today · 16:30'],
    confidentiality: 'Vetted and supervised under psychologist guidance. Refers to medical/clinical care when needed.',
  },
  {
    id: 'st-musl-1',
    name: 'Muslim Spiritual Support',
    roleLabel: 'Religious support',
    category: 'religious',
    faithPath: 'muslim',
    avatar: '/images/support/muslim-support.jpg',
    verified: true,
    languages: ['am', 'om', 'en'],
    languageLabels: 'Amharic, Afaan Oromoo, English',
    focus: 'Faith-sensitive spiritual support & compassionate listening',
    areas: 'Spiritual care, listening, support',
    availability: 'Today, 3–6 PM',
    availableNow: true,
    slots: ['Join live queue now', 'Today · 17:00'],
    confidentiality: 'Vetted and supervised under psychologist guidance. Your privacy is respected.',
  },
  {
    id: 'st-prot-1',
    name: 'Protestant Spiritual Support',
    roleLabel: 'Religious support',
    category: 'religious',
    faithPath: 'protestant',
    avatar: '/images/support/protestant-support.jpg',
    verified: true,
    languages: ['am', 'om', 'en'],
    languageLabels: 'Amharic, Afaan Oromoo, English',
    focus: 'Faith-sensitive pastoral support & safe referrals',
    areas: 'Pastoral care, safe referrals',
    availability: 'Tomorrow',
    availableNow: false,
    slots: ['Join live queue now', 'Tomorrow · 10:30'],
    confidentiality: 'Vetted and supervised under psychologist guidance.',
  },
  {
    id: 'st-cath-1',
    name: 'Catholic Spiritual Support',
    roleLabel: 'Religious support',
    category: 'religious',
    faithPath: 'catholic',
    avatar: '/images/support/catholic-support.jpg',
    verified: true,
    languages: ['am', 'en'],
    languageLabels: 'Amharic, English',
    focus: 'Faith-sensitive spiritual care & referral support',
    areas: 'Spiritual care, referral support',
    availability: 'Tomorrow',
    availableNow: false,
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
