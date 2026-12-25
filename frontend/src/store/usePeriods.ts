import { useCallback, useMemo } from 'react'
import type { BreakdownField, CountdownUnit, KalenPeriod, PeriodUnit } from '@/types'
import { generateId } from '@/lib/utils'
import { useSyncedCollection, type AppliedSummary, type CollectionConnection } from '@/hooks/useSyncedCollection'

// Defaults de personalización para períodos nuevos o antiguos (migración suave)
export const DEFAULT_FIELDS: BreakdownField[] = ['day', 'week', 'month', 'year']
export const DEFAULT_COUNTDOWN_UNIT: CountdownUnit = 'days'

const STORAGE_KEY = 'kalen_periods'
const OUTBOX_KEY = 'kalen_outbox_periods'
const UNITS: PeriodUnit[] = ['days', 'weeks', 'months', 'exact']
const FIELDS: BreakdownField[] = ['week', 'day', 'month', 'year']
const COUNTDOWN_UNITS: CountdownUnit[] = ['hours', 'days', 'weeks', 'months', 'years']

function normalizePeriod(value: unknown): KalenPeriod | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null
  if (typeof raw.start !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.start)) return null
  if (typeof raw.end !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.end)) return null
  const fields = Array.isArray(raw.fields)
    ? raw.fields.filter((field): field is BreakdownField => FIELDS.includes(field as BreakdownField))
    : DEFAULT_FIELDS
  return {
    id: raw.id,
    title: raw.title.trim(),
    start: raw.start,
    end: raw.end,
    unit: UNITS.includes(raw.unit as PeriodUnit) ? raw.unit as PeriodUnit : 'exact',
    fields,
    countdownUnit: COUNTDOWN_UNITS.includes(raw.countdownUnit as CountdownUnit)
      ? raw.countdownUnit as CountdownUnit
      : DEFAULT_COUNTDOWN_UNIT,
    created: typeof raw.created === 'number' && Number.isFinite(raw.created) ? raw.created : 0,
    updated: typeof raw.updated === 'number' && Number.isFinite(raw.updated) ? raw.updated : 0,
  }
}

// Construye un período a partir de inicio + duración, o de fechas exactas.
export function computeEndDate(start: string, unit: PeriodUnit, amount: number): string {
  if (unit === 'exact' || amount <= 0) return start
  const d = new Date(start + 'T12:00')
  if (Number.isNaN(d.getTime())) return start
  if (unit === 'days') d.setDate(d.getDate() + amount)
  else if (unit === 'weeks') d.setDate(d.getDate() + amount * 7)
  else if (unit === 'months') d.setMonth(d.getMonth() + amount)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Calcula el progreso (0..1) y días restantes de un período.
export function getPeriodProgress(period: KalenPeriod, now: Date = new Date()) {
  const start = new Date(period.start + 'T12:00')
  const end = new Date(period.end + 'T12:00')
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const totalMs = end.getTime() - start.getTime()
  const elapsedMs = today.getTime() - start.getTime()
  const progress = totalMs <= 0 ? 1 : Math.max(0, Math.min(1, elapsedMs / totalMs))
  const daysLeft = Math.max(0, Math.round((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
  const daysTotal = Math.max(1, Math.round(totalMs / (1000 * 60 * 60 * 24)) + 1)
  return {
    progress,
    daysLeft: Math.max(0, daysLeft),
    daysTotal,
    isActive: today >= start && today <= end,
    isPast: today > end,
    isFuture: today < start,
    msLeft: Math.max(0, end.getTime() - now.getTime()),
    msTotal: Math.max(0, totalMs),
  }
}

// Devuelve el texto del contador según la unidad elegida.
// Las comparaciones de día se hacen a mediodía local para evitar desfases.
export function getCountdownText(period: KalenPeriod, now: Date = new Date()): string {
  const start = new Date(period.start + 'T12:00')
  const end = new Date(period.end + 'T12:00')
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const unit = period.countdownUnit ?? DEFAULT_COUNTDOWN_UNIT

  if (today > end) return 'Finalizado'
  // Si el período aún no empieza (por día), mostramos cuánto falta para el inicio.
  if (today < start) {
    const ms = start.getTime() - today.getTime()
    return `Empieza en ${formatRemaining(ms, unit)}`
  }
  // Si empezó hoy o antes, contamos hasta el final.
  const ms = Math.max(0, end.getTime() - today.getTime())
  if (today.getTime() === end.getTime()) return 'Termina hoy'
  return `Faltan ${formatRemaining(ms, unit)} para culminar`
}

function pluralize(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}

function toUnitCount(ms: number, unit: CountdownUnit): number {
  const hours = ms / 3_600_000
  const days = hours / 24
  switch (unit) {
    case 'hours':  return Math.ceil(hours)
    case 'days':   return Math.ceil(days)
    case 'weeks':  return Math.ceil(days / 7)
    case 'months': return Math.ceil(days / 30.4375)
    case 'years':  return Math.ceil(days / 365.25)
  }
}

function unitLabel(unit: CountdownUnit, n: number): string {
  switch (unit) {
    case 'hours':  return pluralize(n, 'hora', 'horas')
    case 'days':   return pluralize(n, 'día', 'días')
    case 'weeks':  return pluralize(n, 'semana', 'semanas')
    case 'months': return pluralize(n, 'mes', 'meses')
    case 'years':  return pluralize(n, 'año', 'años')
  }
}

function formatRemaining(ms: number, unit: CountdownUnit): string {
  return unitLabel(unit, Math.max(1, toUnitCount(ms, unit)))
}

// Desglose bonito: "Semana 3 · Día 2 · Mes 1 · Año 1"
export function getPeriodBreakdown(period: KalenPeriod, now: Date = new Date()) {
  const start = new Date(period.start + 'T12:00')
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const diffDays = Math.max(0, Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
  const totalWeeks = Math.floor(diffDays / 7) + 1
  const dayOfWeek = (diffDays % 7) + 1
  const totalMonths = (today.getFullYear() - start.getFullYear()) * 12 + (today.getMonth() - start.getMonth()) + 1
  const totalYears = today.getFullYear() - start.getFullYear() + 1
  return {
    week: Math.max(1, totalWeeks),
    day: dayOfWeek,
    month: Math.max(1, totalMonths),
    year: Math.max(1, totalYears),
    diffDays,
  }
}

export function usePeriods(
  connection: CollectionConnection,
  onApplied?: (summary: AppliedSummary) => void,
) {
  const collection = useSyncedCollection<KalenPeriod>({
    domain: 'periods',
    storageKey: STORAGE_KEY,
    outboxKey: OUTBOX_KEY,
    endpoint: '/api/periods',
    field: 'periods',
    normalize: normalizePeriod,
    connection,
    onApplied,
  })

  const addPeriod = useCallback((data: Omit<KalenPeriod, 'id' | 'created' | 'updated'>) => {
    const now = Date.now()
    const period: KalenPeriod = { ...data, id: generateId(), created: now, updated: now }
    return collection.addItem(period)
  }, [collection.addItem])

  const updatePeriod = useCallback((id: string, data: Partial<Omit<KalenPeriod, 'id' | 'created'>>) => {
    collection.updateItem(id, data)
  }, [collection.updateItem])

  const deletePeriod = useCallback((id: string) => {
    collection.deleteItem(id)
  }, [collection.deleteItem])

  const activePeriods = useMemo(
    () => collection.items
      .filter(period => !getPeriodProgress(period).isPast)
      .sort((a, b) => a.end.localeCompare(b.end)),
    [collection.items],
  )

  return {
    periods: collection.items,
    activePeriods,
    addPeriod,
    updatePeriod,
    deletePeriod,
    pending: collection.pending,
    applyPending: collection.applyPending,
    dismissPending: collection.dismissPending,
    syncNow: collection.syncNow,
  }
}
