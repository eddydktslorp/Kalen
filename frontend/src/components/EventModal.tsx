import { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { ModalOverlay } from '@/components/ModalOverlay'
import { ColorField } from '@/components/ColorField'
import { useModalLock } from '@/hooks/useModalLock'
import type { KalenEvent, EventColor, EventCategory } from '@/types'
import { EMOJI_OPTIONS, CATEGORY_META, toDateKey } from '@/lib/utils'

interface EventModalProps {
  open: boolean; initialDate?: string; event?: KalenEvent | null
  onSave: (data: Omit<KalenEvent, 'id' | 'created' | 'updated'>) => void
  onClose: () => void
}

const CATEGORIES: EventCategory[] = ['exam', 'task', 'class', 'meeting', 'personal', 'health', 'other']

const defaultForm = () => ({
  title: '',
  date: toDateKey(new Date()),
  time: '',
  endTime: '',
  category: 'class' as EventCategory,
  color: 'orange' as EventColor,
  emoji: '📚',
  note: '',
  allDay: false,
})

export function EventModal({ open, initialDate, event, onSave, onClose }: EventModalProps) {
  const [form, setForm] = useState(defaultForm)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    const safeInitialDate = typeof initialDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(initialDate) ? initialDate : toDateKey(new Date())
    setForm(event
      ? { title: event.title, date: event.date, time: event.time||'', endTime: event.endTime||'', category: event.category, color: event.color, emoji: event.emoji, note: event.note||'', allDay: event.allDay||false }
      : { ...defaultForm(), date: safeInitialDate })
    setErrors({})
  }, [open, event, initialDate])

  useModalLock(open, onClose)

  const set = useCallback((key: string, val: unknown) => setForm(f => ({ ...f, [key]: val })), [])

  const handleSave = useCallback(() => {
    const e: Record<string, string> = {}
    if (!form.title.trim()) e.title = 'Escribe un nombre'
    if (!form.date) e.date = 'Selecciona una fecha'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    onSave({
      title: form.title.trim(),
      date: form.date,
      time: form.time || undefined,
      endTime: form.endTime || undefined,
      category: form.category,
      color: form.color,
      emoji: form.emoji,
      note: form.note.trim() || undefined,
      allDay: form.allDay,
    })
    onClose()
  }, [form, onSave, onClose])

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg-surface2)', border: '2px solid var(--border-strong)', color: 'var(--text-primary)',
    borderRadius: '0.75rem', padding: '12px 14px', width: '100%', fontFamily: 'DM Sans, sans-serif',
    caretColor: 'var(--accent)', fontSize: '0.92rem', outline: 'none', transition: 'border-color 0.15s',
  }
  const labelClass = 'block font-mono text-[10px] font-bold uppercase tracking-widest mb-2'

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center">
          <ModalOverlay onClick={onClose} />
          <motion.div
            role="dialog" aria-modal="true" aria-label={event ? 'Editar evento' : 'Nuevo evento'}
            className="relative w-full max-w-lg md:w-[28rem]"
            style={{ willChange: 'transform' }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 480, mass: 0.6 }}>
            <div className="rounded-t-3xl md:rounded-2xl p-6 pb-[calc(1.75rem+var(--safe-bottom-inset))] md:pb-6 max-h-[calc(100dvh-var(--safe-top-inset)-0.5rem)] overflow-y-auto border-t-[3px] md:border-[3px] md:shadow-[6px_6px_0_var(--text-primary)]"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
              <div className="w-12 h-1.5 rounded-full mx-auto mb-6 md:hidden" style={{ background: 'var(--text-primary)' }} />
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl uppercase tracking-tight" style={{ color: 'var(--text-primary)' }}>{event ? 'Editar' : 'Nuevo'}</h2>
                <button onClick={onClose} aria-label="Cerrar" className="w-9 h-9 rounded-xl flex items-center justify-center border-[3px]" style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}><X size={16} strokeWidth={2.5} /></button>
              </div>

              <div className="mb-4">
                <label htmlFor="ev-title" className={labelClass} style={{ color: 'var(--text-dim)' }}>Nombre del evento</label>
                <input id="ev-title" autoFocus value={form.title} onChange={e => set('title', e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSave()}
                  placeholder="Ej: Examen de Cálculo III..." style={{ ...inputStyle, borderColor: errors.title ? 'var(--event-red)' : 'var(--border-strong)' }} />
                {errors.title && <p className="font-mono text-[10px] mt-1.5 font-bold" style={{ color: 'var(--event-red)' }}>{errors.title}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label htmlFor="ev-date" className={labelClass} style={{ color: 'var(--text-dim)' }}>Fecha</label>
                  <input id="ev-date" type="date" value={form.date} onChange={e => set('date', e.target.value)}
                    style={{ ...inputStyle, borderColor: errors.date ? 'var(--event-red)' : 'var(--border-strong)' }} />
                  {errors.date && <p className="font-mono text-[10px] mt-1.5 font-bold" style={{ color: 'var(--event-red)' }}>{errors.date}</p>}
                </div>
                <div>
                  <label htmlFor="ev-time" className={labelClass} style={{ color: 'var(--text-dim)' }}>Hora</label>
                  <input id="ev-time" type="time" value={form.time} onChange={e => set('time', e.target.value)} style={inputStyle} />
                </div>
              </div>

              <div className="mb-4">
                <label className={labelClass} style={{ color: 'var(--text-dim)' }}>Categoría</label>
                <div className="grid grid-cols-4 gap-2">
                  {CATEGORIES.map(cat => {
                    const meta = CATEGORY_META[cat]; const active = form.category === cat
                    return (
                      <button key={cat} onClick={() => set('category', cat)} aria-pressed={active}
                        className="flex flex-col items-center gap-1 p-2 rounded-xl text-xs font-grotesk font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 border-2"
                        style={{ background: active ? 'var(--accent)' : 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: active ? 'var(--ink)' : 'var(--text-dim)' }}>
                        <span className="text-base">{meta.emoji}</span>
                        <span className="leading-none">{meta.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mb-4">
                <ColorField value={form.color} onChange={color => set('color', color)} />
              </div>

              <div className="mb-4">
                <label className={labelClass} style={{ color: 'var(--text-dim)' }}>Ícono</label>
                <div className="flex gap-2 flex-wrap">
                  {EMOJI_OPTIONS.map(em => {
                    const active = form.emoji === em
                    return (
                      <button key={em} onClick={() => set('emoji', em)} aria-label={`Ícono ${em}`} aria-pressed={active}
                        className="w-10 h-10 rounded-xl text-base flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 border-2"
                        style={{ background: active ? 'var(--accent)' : 'var(--bg-surface2)', borderColor: active ? 'var(--text-primary)' : 'transparent', transform: active ? 'scale(1.1)' : 'scale(1)' }}>
                        {em}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mb-6">
                <label htmlFor="ev-note" className={labelClass} style={{ color: 'var(--text-dim)' }}>Nota (opcional)</label>
                <textarea id="ev-note" value={form.note} onChange={e => set('note', e.target.value)} placeholder="Detalles, recordatorios..." rows={2} style={{ ...inputStyle, resize: 'none' }} />
              </div>

              <div className="flex gap-3">
                <button onClick={onClose} className="flex-1 py-3.5 rounded-xl font-grotesk font-bold text-sm transition-all border-[3px]"
                  style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-dim)' }}>
                  Cancelar
                </button>
                <button onClick={handleSave} className="flex-[2] py-3.5 rounded-xl font-display uppercase tracking-wider text-sm transition-all active:scale-[0.98] border-[3px] shadow-[4px_4px_0_var(--text-primary)]"
                  style={{ background: 'var(--accent)', color: 'var(--ink)', borderColor: 'var(--text-primary)' }}>
                  {event ? 'Guardar' : 'Agregar'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
