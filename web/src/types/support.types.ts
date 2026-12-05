import type { FaithPath, Lang } from './user.types'

export type CounsellorType = 'therapist' | 'religious'

export type CounsellorProfile = {
  id: string
  name: string
  roleLabel: string
  category: CounsellorType
  faithPath?: Exclude<FaithPath, 'neutral'>
  avatar?: string
  verified?: boolean
  languages: Lang[]
  languageLabels: string
  focus: string
  areas: string
  availability: string
  availableNow?: boolean
  slots: string[]
  confidentiality: string
}

export type Session = {
  id: string
  nickname: string
  counsellorType: CounsellorType
  faithPath: FaithPath
  mode: 'chat' | 'audio' // chat or audio only (no video)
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
