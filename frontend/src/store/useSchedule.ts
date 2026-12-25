import { useCallback, useEffect, useState } from 'react'
import type { ScheduleBlock, ScheduleConfig } from '@/types'
import { generateId, isValidEventColor } from '@/lib/utils'
import { useSyncedCollection, type AppliedSummary, type CollectionConnection } from '@/hooks/useSyncedCollection'

const BLOCKS_KEY = 'kalen_schedule_blocks'
const OUTBOX_KEY = 'kalen_outbox_schedule'
const CONFIG_KEY = 'kalen_schedule_config'

export const DEFAULT_SCHEDULE_CONFIG: ScheduleConfig = {
  startHour: 7,
  endHour: 22,
  showSunday: false,
  showSaturday: true,
}

function clampHour(value: unknown, min: number, max: number, fallback: number): number {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(min, Math.min(max, Math.round(number)))
}

function loadConfig(): ScheduleConfig {
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null')
    if (raw && typeof raw === 'object') {
      return {
        startHour: clampHour(raw.startHour, 0, 22, DEFAULT_SCHEDULE_CONFIG.startHour),
        endHour: clampHour(raw.endHour, 2, 24, DEFAULT_SCHEDULE_CONFIG.endHour),
        showSunday: typeof raw.showSunday === 'boolean' ? raw.showSunday : DEFAULT_SCHEDULE_CONFIG.showSunday,
        showSaturday: typeof raw.showSaturday === 'boolean' ? raw.showSaturday : DEFAULT_SCHEDULE_CONFIG.showSaturday,
      }
    }
  } catch { /* datos dañados: usar defaults */ }
  return DEFAULT_SCHEDULE_CONFIG
}

function normalizeBlock(value: unknown): ScheduleBlock | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.subject !== 'string' || !raw.subject.trim()) return null
  if (typeof raw.day !== 'number' || !Number.isInteger(raw.day) || raw.day < 0 || raw.day > 6) return null
  if (typeof raw.startTime !== 'string' || !/^\d{2}:\d{2}$/.test(raw.startTime)) return null
  if (typeof raw.endTime !== 'string' || !/^\d{2}:\d{2}$/.test(raw.endTime)) return null
  const color = isValidEventColor(raw.color) ? raw.color : 'blue'
  return {
    id: raw.id,
    subject: raw.subject.trim(),
    tutor: typeof raw.tutor === 'string' && raw.tutor ? raw.tutor : undefined,
    theory: typeof raw.theory === 'number' && Number.isFinite(raw.theory) ? raw.theory : undefined,
    practice: typeof raw.practice === 'number' && Number.isFinite(raw.practice) ? raw.practice : undefined,
    day: raw.day,
    startTime: raw.startTime,
    endTime: raw.endTime,
    color,
    note: typeof raw.note === 'string' && raw.note ? raw.note : undefined,
    created: typeof raw.created === 'number' && Number.isFinite(raw.created) ? raw.created : 0,
    updated: typeof raw.updated === 'number' && Number.isFinite(raw.updated) ? raw.updated : 0,
  }
}

export function useSchedule(
  connection: CollectionConnection,
  onApplied?: (summary: AppliedSummary) => void,
) {
  const [config, setConfig] = useState<ScheduleConfig>(loadConfig)
  const collection = useSyncedCollection<ScheduleBlock>({
    domain: 'schedule',
    storageKey: BLOCKS_KEY,
    outboxKey: OUTBOX_KEY,
    endpoint: '/api/schedule',
    field: 'blocks',
    normalize: normalizeBlock,
    connection,
    onApplied,
  })

  useEffect(() => {
    try { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)) } catch { /* ignorar */ }
  }, [config])

  const addBlock = useCallback((data: Omit<ScheduleBlock, 'id' | 'created' | 'updated'>) => {
    const now = Date.now()
    const block: ScheduleBlock = { ...data, id: generateId(), created: now, updated: now }
    return collection.addItem(block)
  }, [collection.addItem])

  const updateBlock = useCallback((id: string, data: Partial<Omit<ScheduleBlock, 'id' | 'created'>>) => {
    collection.updateItem(id, data)
  }, [collection.updateItem])

  const deleteBlock = useCallback((id: string) => {
    collection.deleteItem(id)
  }, [collection.deleteItem])

  const updateConfig = useCallback((patch: Partial<ScheduleConfig>) => {
    setConfig(previous => ({ ...previous, ...patch }))
  }, [])

  return {
    blocks: collection.items,
    config,
    addBlock,
    updateBlock,
    deleteBlock,
    updateConfig,
    pending: collection.pending,
    applyPending: collection.applyPending,
    dismissPending: collection.dismissPending,
    syncNow: collection.syncNow,
  }
}
