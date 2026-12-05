// Staff API client. The staff token lives in sessionStorage: it is gone when the tab closes.
import type { Staff } from './types'

const KEY = 'mela-staff'

export type StaffSession = { token: string; staff: Staff }

export function currentStaff(): StaffSession | null {
  const raw = sessionStorage.getItem(KEY)
  return raw ? (JSON.parse(raw) as StaffSession) : null
}

export function signOut() {
  sessionStorage.removeItem(KEY)
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function login(username: string, password: string): Promise<StaffSession> {
  const s = await request<StaffSession>('POST', '/api/staff/login', { username, password }, false)
  sessionStorage.setItem(KEY, JSON.stringify(s))
  return s
}

export async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown, auth = true): Promise<T> {
  const token = currentStaff()?.token
  const res = await fetch(path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? res.statusText)
  return data as T
}

/** Live events: GET /api/staff/events, /api/staff/sessions/{id}/events, /api/partner/events */
export function events(path: string, types: string[], onEvent: (type: string, data: unknown) => void): () => void {
  const token = currentStaff()?.token ?? ''
  const es = new EventSource(`${path}?token=${encodeURIComponent(token)}`)
  for (const t of types) es.addEventListener(t, (e) => onEvent(t, JSON.parse((e as MessageEvent).data)))
  return () => es.close()
}
