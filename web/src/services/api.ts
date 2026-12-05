import { on } from '@/lib/events'
import { secureGet, secureSet } from '@/lib/secure-storage'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export class Offline extends Error {
  constructor() {
    super('No connection')
  }
}

/**
 * Base URL of the Go API, without a trailing slash, from NEXT_PUBLIC_API_URL at build time
 * (for example the Render service URL when the PWA is deployed on Vercel).
 * Empty means same origin: `next dev` proxies /api to the local Go server, and the Go
 * server can also serve the built PWA itself.
 */
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '')

/** Absolute URL for an API path such as "/api/services". */
export function apiUrl(path: string): string {
  return `${API_BASE}${path}`
}

let tokenPromise: Promise<string> | null = null
on('app.locked', () => {
  tokenPromise = null
})

export async function token(): Promise<string> {
  if (!tokenPromise) {
    tokenPromise = (async () => {
      const saved = await secureGet<string>('api:token')
      if (saved) return saved
      const res = await raw<{ token: string }>('POST', '/api/auth/anonymous')
      await secureSet('api:token', res.token)
      return res.token
    })().catch((e) => {
      tokenPromise = null
      throw e
    })
  }
  return tokenPromise
}

async function raw<T>(method: string, path: string, body?: unknown, auth?: string): Promise<T> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Offline()
  let res: Response
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Offline()
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? res.statusText)
  return data as T
}

export async function api<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  return raw<T>(method, path, body, await token())
}

export function publicApi<T>(path: string): Promise<T> {
  return raw<T>('GET', path)
}

export async function events(
  path: string,
  onEvent: (type: string, data: unknown) => void,
  types: string[],
): Promise<() => void> {
  const es = new EventSource(`${apiUrl(path)}?token=${encodeURIComponent(await token())}`)
  for (const type of types) {
    es.addEventListener(type, (e) => onEvent(type, JSON.parse((e as MessageEvent).data)))
  }
  return () => es.close()
}
