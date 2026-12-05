export type Lang = 'en' | 'am' | 'om' | 'ti'
export type Door = 'survivor' | 'supporter'
export type FaithPath = 'orthodox' | 'muslim' | 'protestant' | 'catholic' | 'neutral'

export type UserProfile = {
  language: Lang
  door?: Door
  nickname?: string
  email?: string
  emailNotifications?: boolean
  faithPath?: FaithPath
  /** 'recent' = within 5 days → urgent-care card; 'skipped' or 'not_recent' otherwise */
  firstStep?: 'recent' | 'not_recent' | 'skipped'
  voice: boolean
  reminders: boolean
  onboarded: boolean
}
