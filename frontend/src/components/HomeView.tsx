import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus } from 'lucide-react'
import { isPast } from 'date-fns'
import type { KalenEvent, KalenPeriod } from '@/types'
import { EventCard } from '@/components/EventCard'
import { AlertBanners } from '@/components/AlertBanners'
import { PeriodCard } from '@/components/PeriodCard'
import { MarqueeStrip, TapeLabel, BarcodeTag } from '@/components/collage'
import { getGreeting, getEventDateTime } from '@/lib/utils'
import { getMoodPhrase } from '@/lib/mood'

interface HomeViewProps {
  events: KalenEvent[]
  periods: KalenPeriod[]
  onAdd: () => void
  onEdit: (event: KalenEvent) => void
  onDelete: (id: string) => void
  onNavigateCalendar: () => void
  onAddPeriod: (data: Omit<KalenPeriod, 'id' | 'created' | 'updated'>) => void
  onUpdatePeriod: (id: string, data: Partial<Omit<KalenPeriod, 'id' | 'created'>>) => void
  onDeletePeriod: (id: string) => void
}

export function HomeView({ events, periods, onAdd, onEdit, onDelete, onNavigateCalendar, onAddPeriod, onUpdatePeriod, onDeletePeriod }: HomeViewProps) {
  const greeting = getGreeting()
  const today = new Date()
  const moodPhrase = useMemo(() => getMoodPhrase(events, today), [events])
  const dateLabel = today.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })

  const upcoming = useMemo(() => [...events]
    .filter(e => !isPast(getEventDateTime(e)))
    .sort((a, b) => getEventDateTime(a).getTime() - getEventDateTime(b).getTime())
    .slice(0, 10), [events])

  return (
    <div className="relative">
      {/* HERO tipo cartel */}
      <section className="relative px-4 md:px-0 pt-8 pb-6">
        <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
          <div className="min-w-0">
            <TapeLabel accent="cyan">{dateLabel}</TapeLabel>
          </div>
          <div className="shrink-0"><BarcodeTag label={`KALEN-${today.getFullYear()}`} /></div>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[clamp(2rem,10vw,4.5rem)] md:text-6xl leading-[0.9] tracking-tight uppercase text-outline-accent glitch-hover break-words"
        >
          {greeting}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.06, duration: 0.2 }}
          className="font-grotesk text-lg font-semibold mt-2"
          style={{ color: 'var(--text-muted)' }}
        >
          {moodPhrase}
        </motion.p>
      </section>

      {/* Períodos / rúbricas con contador automático */}
      <PeriodCard
        periods={periods}
        onAdd={onAddPeriod}
        onUpdate={onUpdatePeriod}
        onDelete={onDeletePeriod}
      />

      <MarqueeStrip text="PRÓXIMOS EVENTOS" accent />

      <div className="px-4 py-5">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.04, duration: 0.2 }}>
          <AlertBanners events={events} onNavigate={onNavigateCalendar} />
        </motion.div>

        <motion.button
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06, duration: 0.2 }}
          onClick={() => onAdd()} whileTap={{ scale: 0.97 }}
          className="w-full flex items-center justify-center gap-3 h-14 rounded-2xl mb-6 font-display uppercase tracking-wider text-base border-[3px] transition-all duration-200 shadow-[5px_5px_0_var(--text-primary)] hover:-translate-y-0.5 active:translate-y-0"
          style={{
            background: 'var(--accent)',
            color: 'var(--ink)',
            borderColor: 'var(--text-primary)',
          }}
        >
          <Plus size={20} strokeWidth={3} />
          Agregar evento
        </motion.button>

        <div className="flex items-center justify-between mb-3">
          <p className="font-display text-sm uppercase tracking-widest" style={{ color: 'var(--text-primary)' }}>Agenda</p>
          <button onClick={onNavigateCalendar} className="font-mono text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            Ver calendario →
          </button>
        </div>

        {upcoming.length === 0 ? (
          <div className="text-center py-12 border-[3px] border-dashed rounded-2xl" style={{ borderColor: 'var(--border-strong)' }}>
            <div className="text-4xl mb-3">📭</div>
            <p className="font-grotesk text-sm font-semibold" style={{ color: 'var(--text-dim)' }}>Sin eventos próximos.</p>
            <p className="font-mono text-xs mt-1" style={{ color: 'var(--text-faint)' }}>¡Agrega tu primer evento!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {upcoming.map((ev, i) => (
              <EventCard key={ev.id} event={ev} index={i} onClick={onEdit} onDelete={onDelete} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
