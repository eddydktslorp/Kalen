import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, Clock, Calendar, ChevronRight } from 'lucide-react'
import type { KalenEvent } from '@/types'
import { getAlertLevel, getEventDateTime } from '@/lib/utils'

interface AlertBannersProps { events: KalenEvent[]; onNavigate: () => void }
interface AlertItem { key: string; icon: JSX.Element; text: string; bg: string; color: string }

export function AlertBanners({ events, onNavigate }: AlertBannersProps) {
  const alerts = useMemo<AlertItem[]>(() => {
    const now = new Date()
    const upcoming = events.filter(e => getEventDateTime(e) >= now)
    const urgent = upcoming.filter(e => getAlertLevel(e) === 'urgent')
    const today  = upcoming.filter(e => getAlertLevel(e) === 'today')
    const soon   = upcoming.filter(e => getAlertLevel(e) === 'soon')
    const list: AlertItem[] = []

    if (urgent.length > 0) list.push({ key: 'urgent', icon: <AlertCircle size={16} />,
      text: urgent.length === 1 ? `"${urgent[0].title}" — en menos de 1 hora` : `${urgent.length} eventos muy próximos`,
      bg: 'var(--event-red)', color: 'var(--ink)' })
    if (today.length > 0) list.push({ key: 'today', icon: <Clock size={16} />,
      text: today.length === 1 ? `"${today[0].title}" — hoy` : `${today.length} eventos hoy`,
      bg: 'var(--accent)', color: 'var(--ink)' })
    if (soon.length > 0) list.push({ key: 'soon', icon: <Calendar size={16} />,
      text: soon.length === 1 ? `"${soon[0].title}" — en los próximos días` : `${soon.length} eventos próximos`,
      bg: 'var(--accent-2)', color: 'var(--ink)' })
    return list
  }, [events])

  return (
    <AnimatePresence initial={false}>
      {alerts.map((alert, i) => (
        <motion.button key={alert.key}
          initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14, delay: i * 0.02 }}
          onClick={onNavigate}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border-[3px] text-left mb-2 transition-all duration-150 hover:opacity-90 shadow-[3px_3px_0_var(--text-primary)]"
          style={{ background: alert.bg, borderColor: 'var(--text-primary)', color: alert.color }}>
          <span className="flex-shrink-0">{alert.icon}</span>
          <span className="flex-1 text-sm font-bold leading-tight font-grotesk">{alert.text}</span>
          <ChevronRight size={14} className="flex-shrink-0" />
        </motion.button>
      ))}
    </AnimatePresence>
  )
}