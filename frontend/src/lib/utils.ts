import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, differenceInMinutes, differenceInCalendarDays, isToday, isTomorrow, isPast } from 'date-fns'
import { es } from 'date-fns/locale'
import type { KalenEvent, EventColor, NamedEventColor, AlertLevel } from '@/types'
import { isHexColor } from '@/lib/color'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

// Fecha del evento con hora local coherente (evita desfases UTC del ISOString)
export function getEventDateTime(event: KalenEvent): Date {
  return new Date(event.date + (event.time ? `T${event.time}` : 'T23:59'))
}

// "Mediodía" local de una fecha YYYY-MM-DD para comparaciones por día sin saltos de zona
export function getEventDay(event: KalenEvent): Date {
  return new Date(event.date + 'T12:00')
}
export function getDayDate(date: string): Date {
  return new Date(date + 'T12:00')
}

// Fecha local YYYY-MM-DD (no usar toISOString: en LATAM/UTC- puede adelantar un día)
export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Acceso seguro al color (ver getColor más abajo); usado por helpers de UI.
function colorText(color: string | undefined): string {
  return getColor(color).text
}

export function getAlertLevel(event: KalenEvent): AlertLevel {
  const dt = getEventDateTime(event)
  if (isPast(dt)) return null
  // Los eventos de todo el día (sin hora) no son "urgentes en <1h":
  // se tratan como "hoy" o "próximos".
  if (event.time && !event.allDay && differenceInMinutes(dt, new Date()) <= 60) return 'urgent'
  if (isToday(getEventDay(event))) return 'today'
  if (differenceInCalendarDays(getEventDay(event), new Date()) <= 3) return 'soon'
  return null
}

export function getTimeBadge(event: KalenEvent): { label: string; color: string } {
  const dt = getEventDateTime(event)
  if (isPast(dt)) return { label: 'Pasado', color: 'var(--text-dim)' }
  const mins = differenceInMinutes(dt, new Date())
  if (mins <= 30) return { label: '¡Ahora!', color: 'var(--event-red)' }
  if (mins <= 60) return { label: `${mins} min`, color: 'var(--event-red)' }
  const day = getEventDay(event)
  if (isToday(day)) return { label: 'Hoy', color: 'var(--accent)' }
  if (isTomorrow(day)) return { label: 'Mañana', color: 'var(--accent-light)' }
  const days = differenceInCalendarDays(day, new Date())
  if (days <= 7) return { label: `${days} días`, color: 'var(--accent-dark)' }
  return { label: format(day, 'd MMM', { locale: es }), color: 'var(--text-dim)' }
}

export function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 18) return 'Buenas tardes'
  return 'Buenas noches'
}

// Mapa de colores de eventos — tokens semánticos que funcionan en ambos temas
// Acceso seguro al color: si el evento trae un color desconocido (datos
// corruptos, sync viejo, etc.) cae a un fallback en vez de crashear.
export function getColor(color: string | undefined): { bg: string; text: string; border: string; glow: string } {
  if (isHexColor(color)) {
    return { bg: `${color}24`, text: color, border: `${color}66`, glow: `${color}33` }
  }
  return COLOR_MAP[color as NamedEventColor] ?? COLOR_MAP.orange
}

export const COLOR_MAP: Record<NamedEventColor, { bg: string; text: string; border: string; glow: string }> = {
  red:    { bg: 'color-mix(in srgb, var(--event-red) 14%, transparent)',    text: 'var(--event-red)',    border: 'color-mix(in srgb, var(--event-red) 38%, transparent)',    glow: 'color-mix(in srgb, var(--event-red) 20%, transparent)' },
  orange: { bg: 'color-mix(in srgb, var(--event-orange) 14%, transparent)', text: 'var(--event-orange)', border: 'color-mix(in srgb, var(--event-orange) 38%, transparent)', glow: 'color-mix(in srgb, var(--event-orange) 20%, transparent)' },
  yellow: { bg: 'color-mix(in srgb, var(--event-yellow) 14%, transparent)', text: 'var(--event-yellow)', border: 'color-mix(in srgb, var(--event-yellow) 38%, transparent)', glow: 'color-mix(in srgb, var(--event-yellow) 20%, transparent)' },
  green:  { bg: 'color-mix(in srgb, var(--event-green) 14%, transparent)',  text: 'var(--event-green)',  border: 'color-mix(in srgb, var(--event-green) 38%, transparent)',  glow: 'color-mix(in srgb, var(--event-green) 20%, transparent)' },
  blue:   { bg: 'color-mix(in srgb, var(--event-blue) 14%, transparent)',   text: 'var(--event-blue)',   border: 'color-mix(in srgb, var(--event-blue) 38%, transparent)',   glow: 'color-mix(in srgb, var(--event-blue) 20%, transparent)' },
  purple: { bg: 'color-mix(in srgb, var(--event-purple) 14%, transparent)', text: 'var(--event-purple)', border: 'color-mix(in srgb, var(--event-purple) 38%, transparent)', glow: 'color-mix(in srgb, var(--event-purple) 20%, transparent)' },
  pink:   { bg: 'color-mix(in srgb, var(--event-pink) 14%, transparent)',   text: 'var(--event-pink)',   border: 'color-mix(in srgb, var(--event-pink) 38%, transparent)',   glow: 'color-mix(in srgb, var(--event-pink) 20%, transparent)' },
}

export const CATEGORY_META: Record<string, { label: string; emoji: string }> = {
  exam:     { label: 'Examen',    emoji: '📝' },
  task:     { label: 'Tarea',     emoji: '✅' },
  class:    { label: 'Clase',     emoji: '📚' },
  meeting:  { label: 'Reunión',   emoji: '🤝' },
  personal: { label: 'Personal',  emoji: '⭐' },
  health:   { label: 'Salud',     emoji: '💪' },
  other:    { label: 'Otro',      emoji: '📌' },
}

export const EMOJI_OPTIONS = ['📚','📝','✅','🎯','💡','🚀','🏃','🎉','💊','🤝','⭐','🔬','💻','🎨','📐','🧪','📊','🗣️','🌱','⚡']

export const COLOR_OPTIONS: NamedEventColor[] = ['orange', 'red', 'yellow', 'green', 'blue', 'purple', 'pink']

export function isValidEventColor(value: unknown): value is EventColor {
  return typeof value === 'string' && (COLOR_OPTIONS.includes(value as NamedEventColor) || isHexColor(value))
}
