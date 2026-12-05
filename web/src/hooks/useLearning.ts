'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLock } from '@/contexts/LockContext'
import * as rules from '@/lib/learning'
import { learningRepository } from '@/services/learning.service'
import type { LearningState, SkillCourse } from '@/types/course.types'

export type LoadStatus = 'loading' | 'ready' | 'error'

/**
 * Learner progress for the skills courses. Loads from the repository, applies
 * changes optimistically and rolls back if saving fails.
 */
export function useLearning() {
  const { status: lockStatus } = useLock()
  const [state, setState] = useState<LearningState>(rules.EMPTY_LEARNING_STATE)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [saveError, setSaveError] = useState<string | null>(null)
  const current = useRef(state)
  current.current = state

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const loaded = await learningRepository.load()
      setState(loaded)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    if (lockStatus !== 'unlocked') return
    void load()
  }, [lockStatus, load])

  const commit = useCallback(async (next: LearningState) => {
    const previous = current.current
    if (next === previous) return true
    current.current = next
    setState(next)
    setSaveError(null)
    try {
      await learningRepository.save(next)
      return true
    } catch {
      current.current = previous
      setState(previous)
      setSaveError('Your progress could not be saved on this phone. Please try again.')
      return false
    }
  }, [])

  const enroll = useCallback((courseId: string) => commit(rules.enroll(current.current, courseId)), [commit])
  const openLesson = useCallback(
    (courseId: string, lessonId: string) => commit(rules.openLesson(current.current, courseId, lessonId)),
    [commit],
  )
  const setLessonComplete = useCallback(
    (course: SkillCourse, lessonId: string, complete: boolean) =>
      commit(rules.setLessonComplete(current.current, course, lessonId, complete)),
    [commit],
  )
  const leaveCourse = useCallback((courseId: string) => commit(rules.leaveCourse(current.current, courseId)), [commit])

  return {
    state,
    status,
    saveError,
    dismissSaveError: () => setSaveError(null),
    retry: load,
    enroll,
    openLesson,
    setLessonComplete,
    leaveCourse,
  }
}
