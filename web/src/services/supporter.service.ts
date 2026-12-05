import { SUPPORTER_FAQ, SUPPORTER_MODULES, SUPPORTER_RESPONSIBILITIES, SUPPORTER_WORKFLOW } from '@/data/supporter-guide'
import { secureDel, secureGet, secureSet } from '@/lib/secure-storage'
import type { SupporterModule, SupporterProgress } from '@/types/supporter.types'

/**
 * Supporter guide content is bundled (offline, no API; docs/API.md).
 * Reading progress is stored encrypted on the phone and never sent anywhere.
 */
export const supporterService = {
  getModules(): SupporterModule[] {
    return SUPPORTER_MODULES
  },
  getModule(id: string): SupporterModule | undefined {
    return SUPPORTER_MODULES.find((m) => m.id === id)
  },
  getFaq: () => SUPPORTER_FAQ,
  getWorkflow: () => SUPPORTER_WORKFLOW,
  getResponsibilities: () => SUPPORTER_RESPONSIBILITIES,
}

export const EMPTY_SUPPORTER_PROGRESS: SupporterProgress = { version: 1, readModuleIds: [] }

const STORAGE_KEY = 'supporter:progress'

export const supporterProgressRepository = {
  async load(): Promise<SupporterProgress> {
    const raw = await secureGet<SupporterProgress>(STORAGE_KEY)
    return raw && Array.isArray(raw.readModuleIds) ? { ...EMPTY_SUPPORTER_PROGRESS, ...raw } : EMPTY_SUPPORTER_PROGRESS
  },
  async save(p: SupporterProgress): Promise<void> {
    await secureSet(STORAGE_KEY, p)
  },
  async clear(): Promise<void> {
    await secureDel(STORAGE_KEY)
  },
}
