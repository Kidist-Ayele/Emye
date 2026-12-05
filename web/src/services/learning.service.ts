import { EMPTY_LEARNING_STATE, normalizeLearningState } from '@/lib/learning'
import { secureDel, secureGet, secureSet } from '@/lib/secure-storage'
import type { LearningState } from '@/types/course.types'

/**
 * Where learner progress is kept. UI code depends on this interface only, so the
 * storage can change without touching components.
 *
 * Today: `localLearningRepository`, encrypted on the phone with the PIN
 * (CONVENTIONS.md §4: private data only through secure storage). Nothing is sent
 * to a server and no partner is notified.
 *
 * Future Go backend (not built): a repository calling
 *   GET    /api/learning/progress            → LearningState
 *   PUT    /api/learning/progress/{courseId}  ← CourseProgress
 *   DELETE /api/learning/progress/{courseId}
 * must stay opt-in, because syncing ties course interest to the anonymous token.
 */
export interface LearningRepository {
  load(): Promise<LearningState>
  save(state: LearningState): Promise<void>
  clear(): Promise<void>
}

const STORAGE_KEY = 'learning:progress'

export const localLearningRepository: LearningRepository = {
  async load() {
    const raw = await secureGet<unknown>(STORAGE_KEY)
    return raw === undefined ? EMPTY_LEARNING_STATE : normalizeLearningState(raw)
  },
  async save(state) {
    await secureSet(STORAGE_KEY, state)
  },
  async clear() {
    await secureDel(STORAGE_KEY)
  },
}

export const learningRepository: LearningRepository = localLearningRepository
