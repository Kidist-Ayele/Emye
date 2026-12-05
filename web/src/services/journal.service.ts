import { emit } from '@/lib/events'
import { secureDel, secureGet, secureList, secureSet } from '@/lib/secure-storage'
import type { JournalEntry } from '@/types/journal.types'

export const journalService = {
  async list(): Promise<JournalEntry[]> {
    const keys = await secureList('journal:')
    const items = await Promise.all(keys.map((k) => secureGet<JournalEntry>(k)))
    return items
      .filter((e): e is JournalEntry => Boolean(e && e.id))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  async get(id: string): Promise<JournalEntry | undefined> {
    return secureGet<JournalEntry>(`journal:${id}`)
  },

  async save(input: { id?: string; text: string; prompt?: string; createdAt?: string }): Promise<JournalEntry> {
    const now = new Date().toISOString()
    const id = input.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const entry: JournalEntry = {
      id,
      text: input.text.trim(),
      prompt: input.prompt || undefined,
      createdAt: input.createdAt || now,
      updatedAt: now,
    }
    await secureSet(`journal:${id}`, entry)
    emit('journal.saved', { entryId: id })
    return entry
  },

  async remove(id: string): Promise<void> {
    await secureDel(`journal:${id}`)
  },
}
