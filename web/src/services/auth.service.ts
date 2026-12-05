import { api, token } from './api'

export type SyncProfileInput = {
  nickname: string
  email: string
  emailNotifications: boolean
}

export const authService = {
  ensureAnonymousToken: token,
  syncProfile(input: SyncProfileInput): Promise<{ nickname: string; email: string; emailNotifications: boolean }> {
    return api('POST', '/api/profile', input)
  },
}
