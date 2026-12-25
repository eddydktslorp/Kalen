export type EventCategory =
  | 'exam'
  | 'task'
  | 'class'
  | 'meeting'
  | 'personal'
  | 'health'
  | 'other'

export type NamedEventColor =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'

export type EventColor = NamedEventColor | `#${string}`

export interface KalenEvent {
  id: string
  title: string
  date: string        // YYYY-MM-DD
  time?: string       // HH:mm
  endTime?: string    // HH:mm
  category: EventCategory
  color: EventColor
  emoji: string
  note?: string
  allDay?: boolean
  scope?: EventScope // default 'general'
  created: number     // timestamp
  updated: number     // timestamp
}

// ---- Horario (calendario semanal hora × día) ----
// Bloque de asignatura en un día y franja horaria concretos.
export interface ScheduleBlock {
  id: string
  subject: string      // asignatura
  tutor?: string       // tutor/docente
  theory?: number      // teoría (1,2,3...)
  practice?: number    // práctica (1,2,3...)
  day: number          // 0=Dom .. 6=Sáb
  startTime: string    // HH:mm
  endTime: string      // HH:mm
  color: EventColor
  note?: string
  created: number
  updated: number
}

export interface ScheduleConfig {
  startHour: number    // hora visible inicial (0-23)
  endHour: number      // hora visible final (1-24)
  showSunday: boolean  // mostrar domingo en la grilla
  showSaturday: boolean
}

export type View = 'home' | 'calendar' | 'schedule' | 'sync' | 'settings' | 'notifications'

// Alcance de un evento: los 'schedule' viven en el horario y también en la
// agenda global; los 'general' solo en la agenda global.
export type EventScope = 'general' | 'schedule'

export type AlertLevel = 'urgent' | 'today' | 'soon' | null

// Modo de aceptación de cambios entrantes.
export type SyncMode = 'auto' | 'manual' | 'paused'
export type SyncDomain = 'events' | 'periods' | 'schedule'

export interface DomainSyncStatus {
  syncing: boolean
  online: boolean | null
  lastSync: number | null
  error: string | null
  authRequired: boolean
  pendingCount: number
  outboxCount: number
}

export interface DiscoveredServer {
  url: string
  serverId: string
  hostname: string
  version: string
  requiresPairing: boolean
}

export interface SyncState {
  connected: boolean
  syncing: boolean
  lastSync: Date | null
  serverUrl: string
  mode: SyncMode
  serverId: string | null
  discovered: DiscoveredServer[]
  discovering: boolean
  authRequired: boolean
  error: string | null
  pendingCount: number
  outboxCount: number
}

export interface PendingChangeItem {
  key: string
  domain: SyncDomain
  id: string
  kind: 'upsert' | 'delete'
  label: string
  detail?: string
}

// ---- Períodos / rúbricas (semestre, curso, proyecto...) ----
// Un período tiene fecha de inicio y de fin y muestra un contador automático.
export type PeriodUnit = 'days' | 'weeks' | 'months' | 'exact'

// Campos del desglose que se muestran en la tarjeta, en orden.
export type BreakdownField = 'week' | 'day' | 'month' | 'year'

// Unidad del contador "faltan ...". Orden lógico: horas → días → semanas → meses → años.
export type CountdownUnit = 'hours' | 'days' | 'weeks' | 'months' | 'years'

export interface KalenPeriod {
  id: string
  title: string
  start: string        // YYYY-MM-DD
  end: string          // YYYY-MM-DD
  unit: PeriodUnit     // cómo el usuario definió la duración (informativo)
  // Personalización visual:
  fields: BreakdownField[]   // qué mostrar y en qué orden (vacío = ninguno)
  countdownUnit: CountdownUnit
  created: number
  updated: number
}
