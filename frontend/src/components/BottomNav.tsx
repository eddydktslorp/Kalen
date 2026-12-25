import { motion } from 'framer-motion'
import { Home, Calendar, Wifi, Settings, Table2 } from 'lucide-react'
import type { View } from '@/types'

interface BottomNavProps {
  current: View
  onChange: (v: View) => void
  syncConnected: boolean
  pendingCount: number
}

const NAV_ITEMS: { view: View; Icon: React.ElementType; label: string; code: string }[] = [
  { view: 'home',     Icon: Home,     label: 'Inicio',     code: '01' },
  { view: 'calendar', Icon: Calendar, label: 'Calendario', code: '02' },
  { view: 'schedule', Icon: Table2,   label: 'Horario',    code: '03' },
  { view: 'sync',     Icon: Wifi,     label: 'Sync',       code: '04' },
  { view: 'settings', Icon: Settings, label: 'Ajustes',    code: '05' },
]

export function BottomNav({ current, onChange, syncConnected, pendingCount }: BottomNavProps) {
  return (
    <nav
      className="bottom-nav fixed bottom-0 left-0 right-0 z-30 border-t-[3px] md:bottom-auto md:top-0 md:left-0 md:right-auto md:h-full md:w-20 md:border-t-0 md:border-r-[3px]"
      style={{ borderColor: 'var(--text-primary)' }}
      aria-label="Navegación principal"
    >
      <div className="bottom-nav-inner flex max-w-lg mx-auto md:max-w-none md:flex-col md:h-full md:justify-center md:gap-2 md:px-2">
        {NAV_ITEMS.map(({ view, Icon, label, code }) => {
          const active = current === view || (view === 'settings' && current === 'notifications')
          return (
            <button
              key={view}
              onClick={() => onChange(view)}
              aria-current={active ? 'page' : undefined}
              className="flex-1 md:flex-none flex flex-col items-center justify-center gap-1 px-0.5 pt-2.5 pb-1.5 md:py-3 relative transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 rounded-xl min-h-[52px]"
              style={{ color: active ? 'var(--ink)' : 'var(--text-dim)' }}
            >
              {active && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-x-2 top-1.5 bottom-1.5 md:inset-1.5 rounded-xl"
                  style={{ background: 'var(--accent)' }}
                  transition={{ type: 'spring', stiffness: 520, damping: 34, mass: 0.6 }}
                />
              )}
              <div className="relative z-10">
                <Icon size={20} strokeWidth={active ? 2.5 : 1.75} />
                {view === 'sync' && (
                  pendingCount > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full border flex items-center justify-center font-mono text-[8px] font-bold leading-none"
                      aria-label={`${pendingCount} notificaciones pendientes`}
                      style={{ background: 'var(--event-red)', color: '#fff', borderColor: 'var(--text-primary)' }}>
                      {pendingCount > 9 ? '9+' : pendingCount}
                    </span>
                  ) : (
                    <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full border"
                      aria-hidden="true"
                      style={{ background: syncConnected ? 'var(--event-green)' : 'var(--bg-raised)', borderColor: 'var(--text-primary)' }} />
                  )
                )}
              </div>
              <span className="relative z-10 font-mono text-[8.5px] sm:text-[9px] font-bold uppercase tracking-[0.06em] whitespace-nowrap leading-none">
                <span className="hidden lg:inline">{code} </span>{label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
