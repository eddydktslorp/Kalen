import { motion } from 'framer-motion'
import { Moon, Sun, Check } from 'lucide-react'
import { useTheme } from '@/store/ThemeContext'
import type { ThemeMode } from '@/store/themes'

const MODES: { id: ThemeMode; label: string; Icon: React.ElementType }[] = [
  { id: 'dark', label: 'Oscuro', Icon: Moon },
  { id: 'light', label: 'Claro', Icon: Sun },
]

function Swatch({ colors }: { colors: string[] }) {
  return (
    <div className="flex gap-1">
      {colors.map((c, i) => (
        <span key={i} className="w-4 h-4 rounded-full border" style={{ background: c, borderColor: 'var(--text-primary)' }} />
      ))}
    </div>
  )
}

export function ThemePicker() {
  const { themeId, mode, setThemeId, setMode, themes } = useTheme()

  return (
    <div>
      {/* Modo: oscuro / claro / mono */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {MODES.map(({ id, label, Icon }) => {
          const active = mode === id
          return (
            <button
              key={id}
              onClick={() => setMode(id)}
              aria-pressed={active}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl border-[3px] transition-all focus-visible:outline-none focus-visible:ring-2"
              style={{
                background: active ? 'var(--accent)' : 'var(--bg-surface2)',
                borderColor: 'var(--text-primary)',
                color: active ? 'var(--ink)' : 'var(--text-dim)',
              }}
            >
              <Icon size={17} strokeWidth={2.5} />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider">{label}</span>
            </button>
          )
        })}
      </div>

      {/* Lista de temas */}
      <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-dim)' }}>Tema de color</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {themes.map(t => {
          const active = themeId === t.id
          const tks = mode === 'light' ? t.light : t.dark
          return (
            <motion.button
              key={t.id}
              whileTap={{ scale: 0.97 }}
              onClick={() => setThemeId(t.id)}
              aria-pressed={active}
              className="relative rounded-xl p-3 text-left border-[3px] transition-all focus-visible:outline-none focus-visible:ring-2"
              style={{
                background: tks.bgSurface,
                borderColor: active ? tks.accent : 'var(--text-primary)',
                boxShadow: active ? '3px 3px 0 ' + tks.accent : '3px 3px 0 var(--text-primary)',
              }}
            >
              {active && (
                <span className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: tks.accent, color: tks.ink }}>
                  <Check size={12} strokeWidth={3.5} />
                </span>
              )}
              <Swatch colors={[tks.accent, tks.accent2, tks.bgBase]} />
              <p className="font-grotesk text-xs font-bold mt-2 leading-tight" style={{ color: tks.textPrimary }}>{t.name}</p>
              <p className="font-mono text-[8px] uppercase tracking-wider mt-0.5 leading-tight" style={{ color: tks.textDim }}>{t.description}</p>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
