import { useEffect, useRef, useState } from 'react'
import { Brush, Check, Save, X } from 'lucide-react'
import type { EventColor } from '@/types'
import { COLOR_OPTIONS, getColor } from '@/lib/utils'
import { hexToHsl, hslToHex, isHexColor, normalizeHexColor } from '@/lib/color'

interface ColorFieldProps {
  value: EventColor
  onChange: (color: EventColor) => void
  label?: string
}

const PALETTE_KEY = 'kalen_custom_colors'
const MAX_SAVED = 24

function loadSavedColors(): EventColor[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PALETTE_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter(isHexColor).slice(0, MAX_SAVED)
  } catch {
    return []
  }
}

function saveColorToPalette(color: EventColor): EventColor[] {
  const current = loadSavedColors().filter(item => item.toLowerCase() !== color.toLowerCase())
  const next = [color, ...current].slice(0, MAX_SAVED)
  try { localStorage.setItem(PALETTE_KEY, JSON.stringify(next)) } catch { /* ignorar */ }
  return next
}

function resolveHex(value: EventColor): string {
  if (isHexColor(value)) return value.toLowerCase()
  const color = getColor(value).text
  if (isHexColor(color)) return color.toLowerCase()
  const match = /^var\((--[\w-]+)\)$/.exec(color.trim())
  if (!match) return '#ff9a3d'
  const resolved = getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim()
  return normalizeHexColor(resolved) ?? '#ff9a3d'
}

export function ColorField({ value, onChange, label = 'Color' }: ColorFieldProps) {
  const [open, setOpen] = useState(false)
  const initial = hexToHsl(resolveHex(value))
  const [h, setH] = useState(initial.h)
  const [s, setS] = useState(initial.s)
  const [l, setL] = useState(initial.l)
  const [hexDraft, setHexDraft] = useState(resolveHex(value))
  const [saved, setSaved] = useState<EventColor[]>(loadSavedColors)
  const wheelRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const preview = hslToHex(h, s, l)

  useEffect(() => { setHexDraft(preview) }, [preview])

  const togglePicker = () => {
    if (!open) {
      const next = hexToHsl(resolveHex(value))
      setH(next.h)
      setS(next.s)
      setL(next.l)
      setHexDraft(resolveHex(value))
    }
    setOpen(prev => !prev)
  }

  const pickFromPointer = (clientX: number, clientY: number) => {
    const element = wheelRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const radius = rect.width / 2
    const x = clientX - (rect.left + radius)
    const y = clientY - (rect.top + radius)
    const distance = Math.min(Math.hypot(x, y), radius)
    setH((Math.atan2(y, x) * 180 / Math.PI + 360) % 360)
    setS((distance / radius) * 100)
  }

  const handleHexChange = (text: string) => {
    setHexDraft(text)
    const normalized = normalizeHexColor(text)
    if (!normalized) return
    const next = hexToHsl(normalized)
    setH(next.h)
    setS(next.s)
    setL(next.l)
  }

  const handleSave = () => {
    onChange(preview)
    setSaved(saveColorToPalette(preview))
    setOpen(false)
  }

  const customColors = Array.from(new Set([
    ...(isHexColor(value) ? [value.toLowerCase() as EventColor] : []),
    ...saved.map(item => item.toLowerCase() as EventColor),
  ]))
  const dotLeft = 50 + Math.cos(h * Math.PI / 180) * (s / 100) * 50
  const dotTop = 50 + Math.sin(h * Math.PI / 180) * (s / 100) * 50
  const brightnessOverlay = l >= 50
    ? `rgba(255,255,255,${(l - 50) / 50})`
    : `rgba(0,0,0,${(50 - l) / 50})`

  return (
    <div>
      <label className="block font-mono text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-dim)' }}>{label}</label>
      <div className="flex items-center gap-2 flex-wrap">
        {COLOR_OPTIONS.map(color => {
          const swatch = getColor(color)
          const active = value === color
          return (
            <button key={color} type="button" onClick={() => { onChange(color); setOpen(false) }}
              aria-label={`Color ${color}`} aria-pressed={active}
              className="w-9 h-9 rounded-full border-[3px] flex items-center justify-center transition-all"
              style={{ background: swatch.text, borderColor: active ? 'var(--text-primary)' : 'transparent', transform: active ? 'scale(1.12)' : 'scale(1)' }}>
              {active && <Check size={13} color="#0a0a0a" strokeWidth={3.5} />}
            </button>
          )
        })}
        {customColors.map(color => {
          const active = isHexColor(value) && value.toLowerCase() === color.toLowerCase()
          return (
            <button key={color} type="button" onClick={() => { onChange(color); setOpen(false) }}
              aria-label={`Color guardado ${color}`} aria-pressed={active}
              className="w-9 h-9 rounded-full border-[3px] flex items-center justify-center transition-all"
              style={{ background: color, borderColor: active ? 'var(--text-primary)' : 'var(--text-dim)', transform: active ? 'scale(1.12)' : 'scale(1)' }}>
              {active && <Check size={13} color={hexToHsl(color).l > 58 ? '#0a0a0a' : '#ffffff'} strokeWidth={3.5} />}
            </button>
          )
        })}
        <button type="button" onClick={togglePicker} aria-label="Elegir color personalizado" aria-expanded={open}
          className="w-9 h-9 rounded-full border-[3px] flex items-center justify-center transition-transform active:scale-95"
          style={{ background: open ? 'var(--accent)' : 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: open ? 'var(--ink)' : 'var(--text-primary)' }}>
          <Brush size={15} strokeWidth={2.5} />
        </button>
      </div>

      {open && (
        <div className="mt-3 rounded-xl border-2 p-3" style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="font-grotesk text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Color personalizado</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar selector de color"
              className="w-8 h-8 rounded-lg flex items-center justify-center border-2"
              style={{ borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
              <X size={13} strokeWidth={2.5} />
            </button>
          </div>

          <div ref={wheelRef} role="slider" tabIndex={0} aria-label="Rueda de color"
            aria-valuetext={`Tono ${Math.round(h)}, saturación ${Math.round(s)}`}
            onPointerDown={event => {
              draggingRef.current = true
              event.currentTarget.setPointerCapture(event.pointerId)
              pickFromPointer(event.clientX, event.clientY)
            }}
            onPointerMove={event => { if (draggingRef.current) pickFromPointer(event.clientX, event.clientY) }}
            onPointerUp={() => { draggingRef.current = false }}
            onPointerCancel={() => { draggingRef.current = false }}
            onKeyDown={event => {
              if (event.key === 'ArrowLeft') { event.preventDefault(); setH(prev => (prev + 355) % 360) }
              if (event.key === 'ArrowRight') { event.preventDefault(); setH(prev => (prev + 5) % 360) }
              if (event.key === 'ArrowUp') { event.preventDefault(); setS(prev => Math.min(100, prev + 2)) }
              if (event.key === 'ArrowDown') { event.preventDefault(); setS(prev => Math.max(0, prev - 2)) }
            }}
            className="relative w-40 h-40 sm:w-48 sm:h-48 mx-auto rounded-full border-[3px] touch-none select-none cursor-crosshair"
            style={{
              borderColor: 'var(--text-primary)',
              background: 'conic-gradient(from 90deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
            }}>
            <div className="absolute inset-0 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #ffffff 0%, rgba(255,255,255,0) 72%)' }} />
            <div className="absolute inset-0 rounded-full pointer-events-none" style={{ background: brightnessOverlay }} />
            <span className="absolute w-5 h-5 rounded-full border-[3px] shadow-[0_0_0_2px_#0a0a0a] pointer-events-none"
              style={{ left: `${dotLeft}%`, top: `${dotTop}%`, transform: 'translate(-50%, -50%)', background: preview, borderColor: '#ffffff' }} />
          </div>

          <label className="block mt-3">
            <span className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-dim)' }}>
              <span>Brillo</span><span>{Math.round(l)}</span>
            </span>
            <input type="range" min={0} max={100} step={1} value={Math.round(l)}
              onChange={event => setL(Number(event.target.value))}
              className="w-full h-6 cursor-pointer" style={{ accentColor: preview }} />
          </label>

          <div className="flex items-center gap-2 mt-3">
            <span className="w-10 h-10 rounded-xl border-2 shrink-0" style={{ background: preview, borderColor: 'var(--text-primary)' }} />
            <label className="min-w-0 flex-1">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-dim)' }}>Código de color</span>
              <input value={hexDraft} onChange={event => handleHexChange(event.target.value)}
                onBlur={() => setHexDraft(preview)} maxLength={7} spellCheck={false} autoCapitalize="off"
                aria-label="Código de color hexadecimal" placeholder="#FF9A3D"
                className="w-full min-h-[40px] rounded-xl border-2 px-3 font-mono text-sm uppercase"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }} />
            </label>
          </div>

          <div className="flex gap-2 mt-3">
            <button type="button" onClick={() => setOpen(false)}
              className="flex-1 min-h-[40px] rounded-xl font-grotesk text-xs font-bold border-2"
              style={{ borderColor: 'var(--text-primary)', color: 'var(--text-dim)', background: 'transparent' }}>
              Cancelar
            </button>
            <button type="button" onClick={handleSave} aria-label="Guardar color"
              className="flex-[1.4] min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl font-grotesk text-xs font-bold border-2"
              style={{ borderColor: 'var(--text-primary)', color: 'var(--ink)', background: 'var(--accent)' }}>
              <Save size={14} strokeWidth={2.5} /> Guardar color
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
