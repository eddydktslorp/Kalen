import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { KalenEvent } from '@/types'
import { CalendarGrid } from '@/components/CalendarGrid'
import { EventCard } from '@/components/EventCard'
import { TapeLabel } from '@/components/collage'
import { toDateKey } from '@/lib/utils'

interface CalendarViewProps {
  events: KalenEvent[]
  onAdd: (date?: string) => void
  onEdit: (event: KalenEvent) => void
  onDelete: (id: string) => void
}

export function CalendarView({ events, onAdd, onEdit, onDelete }: CalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const selectedKey = toDateKey(selectedDate)

  const dayEvents = useMemo(
    () => events
      .filter(e => e.date === selectedKey)
      .sort((a, b) => (a.time || '').localeCompare(b.time || '')),
    [events, selectedKey],
  )

  const dateLabel = format(selectedDate, "EEEE d 'de' MMMM", { locale: es })

  return (
    <div className="px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <TapeLabel accent="pink">Calendario</TapeLabel>
        <button onClick={() => onAdd(selectedKey)}
          aria-label="Agregar evento en este día"
          className="w-9 h-9 rounded-xl flex items-center justify-center border-[3px] transition-all shadow-[3px_3px_0_var(--text-primary)] hover:-translate-y-0.5"
          style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
          <Plus size={16} strokeWidth={3} />
        </button>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl border-[3px] p-4 mb-6 shadow-[6px_6px_0_var(--text-primary)]"
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
        <CalendarGrid events={events} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.04, duration: 0.18 }}>
        <p className="font-display text-sm uppercase tracking-widest capitalize mb-3" style={{ color: 'var(--text-primary)' }}>{dateLabel}</p>
        <AnimatePresence initial={false}>
          {dayEvents.length === 0
            ? <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="text-center py-10 border-[3px] border-dashed rounded-2xl" style={{ borderColor: 'var(--border-strong)' }}>
                <p className="font-grotesk text-sm font-semibold" style={{ color: 'var(--text-dim)' }}>Sin eventos este día</p>
              </motion.div>
            : <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {dayEvents.map((ev, i) => (
                  <EventCard key={ev.id} event={ev} index={i} onClick={onEdit} onDelete={onDelete} />
                ))}
              </div>
          }
        </AnimatePresence>
      </motion.div>
    </div>
  )
}