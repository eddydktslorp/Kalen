import { motion } from 'framer-motion'
import { Trash2, ChevronRight, Clock } from 'lucide-react'
import type { KalenEvent } from '@/types'
import { getColor, getTimeBadge, cn } from '@/lib/utils'

interface EventCardProps {
  event: KalenEvent
  onClick: (event: KalenEvent) => void
  onDelete: (id: string) => void
  index?: number
  compact?: boolean
}

export function EventCard({ event, onClick, onDelete, index = 0, compact = false }: EventCardProps) {
  const colors = getColor(event.color)
  const badge = getTimeBadge(event)
  const rotate = index % 2 === 0 ? -0.6 : 0.6

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14, delay: Math.min(index, 5) * 0.015, ease: 'easeOut' }}
      whileHover={{ y: -2 }}
      role="button"
      tabIndex={0}
      aria-label={`Editar evento ${event.title}`}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(event) } }}
      className={cn(
        'group relative flex items-start gap-3 rounded-2xl border-[3px] cursor-pointer transition-[transform,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 shadow-[4px_4px_0_var(--text-primary)]',
        compact ? 'p-3' : 'p-4',
      )}
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', willChange: 'transform, opacity' }}
      onClick={() => onClick(event)}
    >
      {/* Barra de color de categoría */}
      <div className="absolute left-0 top-0 bottom-0 w-2 rounded-l-[13px]" style={{ background: colors.text }} />

      <div className={cn('flex items-center justify-center rounded-xl flex-shrink-0 text-lg border-2', compact ? 'w-8 h-8' : 'w-10 h-10')}
        style={{ background: colors.bg, borderColor: colors.text }}>
        {event.emoji}
      </div>

      <div className="flex-1 min-w-0 pl-1">
        <p className={cn('font-grotesk font-bold leading-tight truncate', compact ? 'text-sm' : 'text-base')}
          style={{ color: 'var(--text-primary)' }}>
          {event.title}
        </p>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {event.time && (
            <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-dim)' }}>
              <Clock size={10} />{event.time}
            </span>
          )}
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
            style={{ background: `${badge.color}20`, color: badge.color, borderColor: badge.color }}>
            {badge.label}
          </span>
        </div>
        {!compact && event.note && (
          <p className="text-xs mt-1.5 line-clamp-1" style={{ color: 'var(--text-dim)' }}>{event.note}</p>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150">
        <button onClick={(e) => { e.stopPropagation(); onDelete(event.id) }}
          aria-label={`Eliminar evento ${event.title}`}
          className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors hover:text-[color:var(--event-red)] focus-visible:outline-none focus-visible:ring-2"
          style={{ color: 'var(--text-dim)' }}>
          <Trash2 size={13} />
        </button>
        <ChevronRight size={14} style={{ color: 'var(--text-dim)' }} />
      </div>
    </motion.div>
  )
}