export type SupporterModuleSection = {
  heading: string
  body: string
  points?: string[]
}

export type SupporterModule = {
  id: string
  order: number
  title: string
  summary: string
  minutes: number
  intro: string
  sections: SupporterModuleSection[]
  /** Helpful phrases a supporter can use. */
  trySaying: string[]
  /** Phrases that cause harm, even when meant kindly. */
  avoidSaying: string[]
  takeaway: string
}

export type SupporterFaq = {
  id: string
  question: string
  answer: string
}

export type SupporterWorkflowStep = {
  id: string
  title: string
  body: string
  href?: string
  linkLabel?: string
}

/** Supporter's own reading progress. Encrypted on this phone. */
export type SupporterProgress = {
  version: 1
  readModuleIds: string[]
  lastModuleId?: string
}
