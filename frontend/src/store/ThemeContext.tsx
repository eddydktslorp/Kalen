import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { THEMES, DEFAULT_THEME_ID, getThemeById, type ThemeMode } from '@/store/themes'
import { isCapacitor } from '@/lib/platform'

export type { ThemeMode }

interface ThemeContextType {
  themeId: string
  mode: ThemeMode
  isDark: boolean
  setThemeId: (id: string) => void
  setMode: (m: ThemeMode) => void
  themes: typeof THEMES
}

const ThemeContext = createContext<ThemeContextType>({
  themeId: DEFAULT_THEME_ID,
  mode: 'dark',
  isDark: true,
  setThemeId: () => {},
  setMode: () => {},
  themes: THEMES,
})

const THEME_ID_KEY = 'kalen_theme_id'
const MODE_KEY = 'kalen_theme_mode'

function getInitialMode(): ThemeMode {
  const saved = localStorage.getItem(MODE_KEY)
  if (saved === 'dark' || saved === 'light') return saved
  const legacy = localStorage.getItem('kalen_theme')
  if (legacy === 'light') return 'light'
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) return 'light'
  return 'dark'
}

function getInitialThemeId(): string {
  const saved = localStorage.getItem(THEME_ID_KEY)
  if (saved && THEMES.some(t => t.id === saved)) return saved
  return DEFAULT_THEME_ID
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<string>(getInitialThemeId)
  const [mode, setModeState] = useState<ThemeMode>(getInitialMode)

  useEffect(() => {
    localStorage.setItem(THEME_ID_KEY, themeId)
    localStorage.setItem(MODE_KEY, mode)
  }, [themeId, mode])

  useEffect(() => {
    const def = getThemeById(themeId)
    const tokens = mode === 'light' ? def.light : def.dark
    const root = document.documentElement
    const map: Record<string, string> = {
      '--bg-base': tokens.bgBase,
      '--bg-surface': tokens.bgSurface,
      '--bg-surface2': tokens.bgSurface2,
      '--bg-raised': tokens.bgRaised,
      '--text-primary': tokens.textPrimary,
      '--text-muted': tokens.textMuted,
      '--text-dim': tokens.textDim,
      '--text-faint': tokens.textFaint,
      '--accent': tokens.accent,
      '--accent-light': tokens.accentLight,
      '--accent-dark': tokens.accentDark,
      '--accent-glow': 'color-mix(in srgb, ' + tokens.accent + ' 22%, transparent)',
      '--accent-2': tokens.accent2,
      '--accent-2-light': tokens.accent2Light,
      '--accent-2-dark': tokens.accent2Dark,
      '--accent-2-glow': 'color-mix(in srgb, ' + tokens.accent2 + ' 22%, transparent)',
      '--accent-3': tokens.accent3,
      '--accent-3-dark': tokens.accent3Dark,
      '--border': tokens.border,
      '--border-accent': tokens.accent,
      '--border-strong': tokens.borderStrong,
      '--glass-bg': tokens.glassBg,
      '--glass-light': tokens.glassLight,
      '--shadow-hard': '6px 6px 0 ' + tokens.accent,
      '--shadow-hard-2': '6px 6px 0 ' + tokens.accent2,
      '--event-red': tokens.eventRed,
      '--event-orange': tokens.eventOrange,
      '--event-yellow': tokens.eventYellow,
      '--event-green': tokens.eventGreen,
      '--event-blue': tokens.eventBlue,
      '--event-purple': tokens.eventPurple,
      '--event-pink': tokens.eventPink,
      '--noise-opacity': String(tokens.noiseOpacity),
      '--ink': tokens.ink,
      '--paper': tokens.paper,
    }
    for (const [k, v] of Object.entries(map)) root.style.setProperty(k, v)
    root.setAttribute('data-theme', mode)
    root.setAttribute('data-theme-id', themeId)
    root.setAttribute('data-theme-mode', mode)
  }, [themeId, mode])

  // En Android los iconos de la barra de estado deben contrastar con el tema
  // claro/oscuro elegido dentro de Kalen, no solo con el modo del sistema.
  useEffect(() => {
    if (!isCapacitor()) return
    void SystemBars.setStyle({
      style: mode === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
    }).catch(() => { /* SystemBars no disponible */ })
  }, [mode])

  const setThemeId = useCallback((id: string) => setThemeIdState(id), [])
  const setMode = useCallback((m: ThemeMode) => setModeState(m), [])

  return (
    <ThemeContext.Provider value={{ themeId, mode, isDark: mode !== 'light', setThemeId, setMode, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
