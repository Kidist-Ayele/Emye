'use client'

import { useCallback, useEffect, useState } from 'react'
import { secureGet, secureSet } from '@/lib/secure-storage'

/**
 * Encrypted local persistence backed by PIN-derived WebCrypto + IndexedDB.
 * Never stores survivor data in plain localStorage.
 */
export function useSecureStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(initialValue)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    secureGet<T>(key)
      .then((saved) => {
        if (active && saved !== undefined) setValue(saved)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [key])

  const save = useCallback(
    async (next: T) => {
      setValue(next)
      await secureSet(key, next)
    },
    [key],
  )

  return { value, loaded, save }
}
