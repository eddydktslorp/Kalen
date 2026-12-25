import { useCallback } from 'react'
import type { EventCategory, KalenEvent } from '@/types'
import { generateId, isValidEventColor } from '@/lib/utils'
import { useSyncedCollection, type AppliedSummary, type CollectionConnection } from '@/hooks/useSyncedCollection'

const STORAGE_KEY = 'kalen_events'
const OUTBOX_KEY = 'kalen_outbox_events'
const CATEGORIES: EventCategory[] = ['exam', 'task', 'class', 'meeting', 'personal', 'health', 'other']

function validTimestamp(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

function normalizeEvent(value: unknown): KalenEvent | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null
  if (typeof raw.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) return null
  const category = CATEGORIES.includes(raw.category as EventCategory) ? raw.category as EventCategory : 'other'
  const color = isValidEventColor(raw.color) ? raw.color : 'orange'
  return {
    id: raw.id,
    title: raw.title.trim(),
    date: raw.date,
    time: typeof raw.time === 'string' && raw.time ? raw.time : undefined,
    endTime: typeof raw.endTime === 'string' && raw.endTime ? raw.endTime : undefined,
    category,
    color,
    emoji: typeof raw.emoji === 'string' && raw.emoji ? raw.emoji : '📌',
    note: typeof raw.note === 'string' && raw.note ? raw.note : undefined,
    allDay: raw.allDay === true,
    scope: raw.scope === 'schedule' ? 'schedule' : 'general',
    created: validTimestamp(raw.created),
    updated: validTimestamp(raw.updated),
  }
}

export function useEvents(
  connection: CollectionConnection,
  onApplied?: (summary: AppliedSummary) => void,
) {
  const collection = useSyncedCollection<KalenEvent>({
    domain: 'events',
    storageKey: STORAGE_KEY,
    outboxKey: OUTBOX_KEY,
    endpoint: '/api/events',
    field: 'events',
    normalize: normalizeEvent,
    connection,
    onApplied,
  })

  const addEvent = useCallback((data: Omit<KalenEvent, 'id' | 'created' | 'updated'>) => {
    const now = Date.now()
    const event: KalenEvent = { ...data, id: generateId(), created: now, updated: now }
    return collection.addItem(event)
  }, [collection.addItem])

  const updateEvent = useCallback((id: string, data: Partial<Omit<KalenEvent, 'id' | 'created'>>) => {
    collection.updateItem(id, data)
  }, [collection.updateItem])

  const deleteEvent = useCallback((id: string) => {
    collection.deleteItem(id)
  }, [collection.deleteItem])

  const importEvents = useCallback((rawEvents: unknown[]) => {
    const now = Date.now()
    const existing = new Map(collection.items.map(event => [event.id, event]))
    let imported = 0
    let skipped = 0
    for (const raw of rawEvents) {
      if (!raw || typeof raw !== 'object') { skipped += 1; continue }
      const candidate = { ...(raw as Record<string, unknown>) }
      if (typeof candidate.id !== 'string' || !candidate.id.trim()) candidate.id = generateId()
      const event = normalizeEvent(candidate)
      if (!event) { skipped += 1; continue }
      const previous = existing.get(event.id)
      if (previous) {
        collection.updateItem(event.id, { ...event, created: previous.created, updated: Math.max(now, previous.updated + 1) })
        existing.set(event.id, event)
      } else {
        const added = { ...event, created: event.created || now, updated: Math.max(now, event.updated || 0) }
        collection.addItem(added)
        existing.set(event.id, added)
      }
      imported += 1
    }
    return { imported, skipped }
  }, [collection.items, collection.addItem, collection.updateItem])

  const clearAll = useCallback((ids?: string[]) => {
    collection.deleteMany(ids ?? collection.items.map(event => event.id))
  }, [collection.deleteMany, collection.items])

  const applyPending = useCallback((selectedIds?: string[]) => {
    return collection.applyPending(selectedIds)
  }, [collection.applyPending])

  const dismissPending = useCallback((selectedIds?: string[]) => {
    return collection.dismissPending(selectedIds)
  }, [collection.dismissPending])

  return {
    events: collection.items,
    addEvent,
    importEvents,
    updateEvent,
    deleteEvent,
    clearAll,
    pendingEvents: collection.pending?.upserts ?? [],
    pendingDeleted: collection.pending?.deleted ?? {},
    applyPending,
    dismissPending,
    syncNow: collection.syncNow,
  }
}
