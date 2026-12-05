export type Lang = 'en' | 'am' | 'om' | 'ti'
export type Door = 'survivor' | 'supporter'
export type FaithPath = 'orthodox' | 'muslim' | 'protestant' | 'catholic' | 'neutral'

export type TextSize = 'default' | 'large' | 'xlarge'
export type ContrastMode = 'standard' | 'high'
/** 'system' follows the phone's reduce-motion setting; 'reduce' always reduces. */
export type MotionMode = 'system' | 'reduce'

/** Display & accessibility preferences. Applied on this device only, while unlocked. */
export type DisplayPreferences = {
  textSize: TextSize
  contrast: ContrastMode
  motion: MotionMode
  underlineLinks: boolean
}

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
  /** Optional so profiles saved before this field existed still load. */
  display?: DisplayPreferences
}
