'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLock } from '@/contexts/LockContext'
import { EMPTY_SUPPORTER_PROGRESS, supporterProgressRepository } from '@/services/supporter.service'
import type { SupporterProgress } from '@/types/supporter.types'
import type { LoadStatus } from './useLearning'

export function useSupporterProgress() {
  const { status: lockStatus } = useLock()
  const [progress, setProgress] = useState<SupporterProgress>(EMPTY_SUPPORTER_PROGRESS)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [saveError, setSaveError] = useState(false)
  const current = useRef(progress)
  current.current = progress

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      setProgress(await supporterProgressRepository.load())
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    if (lockStatus === 'unlocked') void load()
  }, [lockStatus, load])

  const commit = useCallback(async (next: SupporterProgress) => {
    const prev = current.current
    current.current = next
    setProgress(next)
    setSaveError(false)
    try {
      await supporterProgressRepository.save(next)
      return true
    } catch {
      current.current = prev
      setProgress(prev)
      setSaveError(true)
      return false
    }
  }, [])

  const setRead = useCallback(
    (moduleId: string, read: boolean) => {
      const ids = new Set(current.current.readModuleIds)
      if (read) ids.add(moduleId)
      else ids.delete(moduleId)
      return commit({ ...current.current, readModuleIds: [...ids], lastModuleId: moduleId })
    },
    [commit],
  )

  const markVisited = useCallback(
    (moduleId: string) => {
      if (current.current.lastModuleId === moduleId) return Promise.resolve(true)
      return commit({ ...current.current, lastModuleId: moduleId })
    },
    [commit],
  )

  return { progress, status, saveError, retry: load, setRead, markVisited }
}
