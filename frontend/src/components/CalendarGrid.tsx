import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameDay, isToday } from 'date-fns'
import { es } from 'date-fns/locale'
import type { KalenEvent } from '@/types'
import { getColor, toDateKey } from '@/lib/utils'

interface CalendarGridProps {
  events: KalenEvent[]
  selectedDate: Date
  onSelectDate: (date: Date) => void
}

const WEEKDAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá']

export function CalendarGrid({ events, selectedDate, onSelectDate }: CalendarGridProps) {
  const [viewDate, setViewDate] = useState(selectedDate)

  // Si la fecha seleccionada cambia (p. ej. desde otra vista), movemos el mes
  // visible para que el día seleccionado siempre esté en pantalla.
  useEffect(() => {
    setViewDate(prev => {
      if (prev.getFullYear() === selectedDate.getFullYear() && prev.getMonth() === selectedDate.getMonth()) return prev
      return selectedDate
    })
  }, [selectedDate])

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(startOfMonth(viewDate)), end: endOfWeek(endOfMonth(viewDate)) }),
    [viewDate],
  )

  const eventsByDay = useMemo(() => {
    const map = new Map<string, KalenEvent[]>()
    for (const ev of events) {
      const list = map.get(ev.date)
      if (list) list.push(ev)
      else map.set(ev.date, [ev])
    }
    return map
  }, [events])

  const changeMonth = (dir: number) =>
    setViewDate(d => { const nd = new Date(d); nd.setDate(1); nd.setMonth(nd.getMonth() + dir); return nd })

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => changeMonth(-1)} aria-label="Mes anterior"
          className="w-10 h-10 rounded-xl flex items-center justify-center border-[3px] transition-all shadow-[3px_3px_0_var(--text-primary)] hover:-translate-y-0.5"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
          <ChevronLeft size={18} strokeWidth={2.5} />
        </button>
        <h2 className="font-display text-2xl uppercase tracking-tight text-center flex-1" style={{ color: 'var(--text-primary)' }}>
          {format(viewDate, 'MMM yyyy', { locale: es })}
        </h2>
        <button onClick={() => changeMonth(1)} aria-label="Mes siguiente"
          className="w-10 h-10 rounded-xl flex items-center justify-center border-[3px] transition-all shadow-[3px_3px_0_var(--text-primary)] hover:-translate-y-0.5"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
          <ChevronRight size={18} strokeWidth={2.5} />
        </button>
      </div>

      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map(d => (
          <div key={d} className="text-center font-mono text-[10px] font-bold uppercase tracking-wider py-2" style={{ color: 'var(--text-dim)' }}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day, i) => {
          const dayEvents = eventsByDay.get(toDateKey(day)) ?? []
          const isCurrentMonth = day.getMonth() === viewDate.getMonth()
          const isSelected = isSameDay(day, selectedDate)
          const isTodayDay = isToday(day)
          return (
            <motion.button key={i} onClick={() => onSelectDate(day)} whileTap={{ scale: 0.94 }} transition={{ duration: 0.08 }}
              aria-label={format(day, "d 'de' MMMM", { locale: es })}
              aria-pressed={isSelected}
              className="aspect-square min-h-[2.5rem] rounded-xl flex flex-col items-center justify-center gap-0.5 font-grotesk text-sm font-bold transition-all duration-150 border-2 focus-visible:outline-none focus-visible:ring-2"
              style={{
                opacity: !isCurrentMonth ? 0.22 : 1,
                background: isTodayDay ? 'var(--accent)' : isSelected ? 'var(--bg-surface2)' : 'transparent',
                borderColor: isSelected ? 'var(--text-primary)' : 'transparent',
                color: isTodayDay ? 'var(--ink)' : 'var(--text-primary)',
                boxShadow: isSelected && !isTodayDay ? '2px 2px 0 var(--text-primary)' : 'none',
              }}>
              <span>{format(day, 'd')}</span>
              {dayEvents.length > 0 && (
                <div className="flex gap-0.5">
                  {dayEvents.slice(0, 3).map((ev, di) => (
                    <div key={di} className="w-1.5 h-1.5 rounded-full"
                      style={{ background: isTodayDay ? 'var(--ink)' : getColor(ev.color).text }} />
                  ))}
                </div>
              )}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}