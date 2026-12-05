// App-wide events so features never import each other.
// Example: the healing course emits 'lesson.completed'; the gentle guide listens and schedules a nudge.
// To add an event, add it to AppEvents in a small separate PR so nobody collides.

export type AppEvents = {
  'app.unlocked': Record<string, never>
  'app.locked': Record<string, never>
  'lesson.completed': { lessonId: string; step: number }
  'journal.saved': { entryId: string }
  'crisis.raised': { counsellorOnline: boolean }
  'report.sent': { reportId: string }
}

type Handler<K extends keyof AppEvents> = (payload: AppEvents[K]) => void
const handlers = new Map<keyof AppEvents, Set<Handler<never>>>()

export function on<K extends keyof AppEvents>(name: K, fn: Handler<K>): () => void {
  if (!handlers.has(name)) handlers.set(name, new Set())
  handlers.get(name)!.add(fn as Handler<never>)
  return () => handlers.get(name)!.delete(fn as Handler<never>)
}

export function emit<K extends keyof AppEvents>(name: K, payload: AppEvents[K]): void {
  handlers.get(name)?.forEach((fn) => (fn as Handler<K>)(payload))
}
