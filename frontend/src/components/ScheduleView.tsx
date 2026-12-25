import { useMemo, useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, X, Settings2, CalendarDays, Trash2 } from 'lucide-react'
import type { KalenEvent, ScheduleBlock, ScheduleConfig, EventColor } from '@/types'
import { getColor } from '@/lib/utils'
import { EventCard } from '@/components/EventCard'
import { EventModal } from '@/components/EventModal'
import { ColorField } from '@/components/ColorField'
import { TapeLabel } from '@/components/collage'
import { ModalOverlay } from '@/components/ModalOverlay'
import { useModalLock } from '@/hooks/useModalLock'

interface ScheduleViewProps {
  blocks: ScheduleBlock[]
  config: ScheduleConfig
  events: KalenEvent[]
  onAddBlock: (data: Omit<ScheduleBlock, 'id' | 'created' | 'updated'>) => void
  onUpdateBlock: (id: string, data: Partial<Omit<ScheduleBlock, 'id' | 'created'>>) => void
  onDeleteBlock: (id: string) => void
  onUpdateConfig: (patch: Partial<ScheduleConfig>) => void
  onAddEvent: (data: Omit<KalenEvent, 'id' | 'created' | 'updated'>) => void
  onEditEvent: (event: KalenEvent) => void
  onDeleteEvent: (id: string) => void
}

const DAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const DAYS_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const ROW_H_DESKTOP = 58
const ROW_H_MOBILE = 48

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 640 : false)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return isMobile
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}
function fmtHour(h: number): string {
  return `${String(h).padStart(2, '0')}:00`
}

interface BlockModalProps {
  open: boolean
  block: ScheduleBlock | null
  defaultDay: number
  defaultStart: string
  onSave: (data: Omit<ScheduleBlock, 'id' | 'created' | 'updated'>) => void
  onDelete: (id: string) => void
  onClose: () => void
}

function BlockModal({ open, block, defaultDay, defaultStart, onSave, onDelete, onClose }: BlockModalProps) {
  const [subject, setSubject] = useState('')
  const [tutor, setTutor] = useState('')
  const [theory, setTheory] = useState('')
  const [practice, setPractice] = useState('')
  const [day, setDay] = useState(defaultDay)
  const [startTime, setStartTime] = useState(defaultStart)
  const [endTime, setEndTime] = useState('')
  const [color, setColor] = useState<EventColor>('blue')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    if (block) {
      setSubject(block.subject); setTutor(block.tutor || '')
      setTheory(block.theory ? String(block.theory) : ''); setPractice(block.practice ? String(block.practice) : '')
      setDay(block.day); setStartTime(block.startTime); setEndTime(block.endTime)
      setColor(block.color); setNote(block.note || '')
    } else {
      setSubject(''); setTutor(''); setTheory(''); setPractice('')
      setDay(defaultDay); setStartTime(defaultStart)
      const s = toMinutes(defaultStart); const e = Math.min(s + 90, 24 * 60)
      setEndTime(`${String(Math.floor(e / 60)).padStart(2, '0')}:${String(e % 60).padStart(2, '0')}`)
      setColor('blue'); setNote('')
    }
    setError('')
  }, [open, block, defaultDay, defaultStart])

  useModalLock(open, onClose)

  const handleSave = () => {
    if (!subject.trim()) { setError('Ponle una asignatura'); return }
    if (!startTime || !endTime) { setError('Define hora de inicio y fin'); return }
    if (toMinutes(endTime) <= toMinutes(startTime)) { setError('La hora de fin debe ser mayor al inicio'); return }
    onSave({
      subject: subject.trim(), tutor: tutor.trim() || undefined,
      theory: theory ? Number(theory) : undefined, practice: practice ? Number(practice) : undefined,
      day, startTime, endTime, color, note: note.trim() || undefined,
    })
    onClose()
  }

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg-surface2)', border: '2px solid var(--border-strong)', color: 'var(--text-primary)',
    borderRadius: '0.75rem', padding: '11px 13px', width: '100%', fontFamily: 'DM Sans, sans-serif',
    caretColor: 'var(--accent)', fontSize: '0.9rem', outline: 'none',
  }
  const labelClass = 'block font-mono text-[10px] font-bold uppercase tracking-widest mb-1.5'

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center">
          <ModalOverlay onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label={block ? 'Editar bloque' : 'Nuevo bloque'}
            className="relative w-full max-w-lg md:w-[30rem]"
            style={{ willChange: 'transform' }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 480, mass: 0.6 }}>
            <div className="rounded-t-3xl md:rounded-2xl p-6 pb-[calc(1.75rem+var(--safe-bottom-inset))] md:pb-6 max-h-[calc(100dvh-var(--safe-top-inset)-0.5rem)] overflow-y-auto border-t-[3px] md:border-[3px] md:shadow-[6px_6px_0_var(--text-primary)]"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
              <div className="w-12 h-1.5 rounded-full mx-auto mb-5 md:hidden" style={{ background: 'var(--text-primary)' }} />
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-2xl uppercase tracking-tight" style={{ color: 'var(--text-primary)' }}>{block ? 'Editar bloque' : 'Nuevo bloque'}</h2>
                <button onClick={onClose} aria-label="Cerrar" className="w-9 h-9 rounded-xl flex items-center justify-center border-[3px]" style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}><X size={16} strokeWidth={2.5} /></button>
              </div>

              <div className="mb-4">
                <label htmlFor="bl-subject" className={labelClass} style={{ color: 'var(--text-dim)' }}>Asignatura</label>
                <input id="bl-subject" autoFocus value={subject} onChange={e => setSubject(e.target.value)} placeholder="Ej: Cálculo III" style={inputStyle} />
              </div>

              <div className="mb-4">
                <label htmlFor="bl-tutor" className={labelClass} style={{ color: 'var(--text-dim)' }}>Tutor / Docente</label>
                <input id="bl-tutor" value={tutor} onChange={e => setTutor(e.target.value)} placeholder="Ej: Prof. Ramírez" style={inputStyle} />
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label htmlFor="bl-theory" className={labelClass} style={{ color: 'var(--text-dim)' }}>Teoría</label>
                  <input id="bl-theory" type="number" min={1} value={theory} onChange={e => setTheory(e.target.value)} placeholder="1" style={inputStyle} />
                </div>
                <div>
                  <label htmlFor="bl-practice" className={labelClass} style={{ color: 'var(--text-dim)' }}>Práctica</label>
                  <input id="bl-practice" type="number" min={1} value={practice} onChange={e => setPractice(e.target.value)} placeholder="1" style={inputStyle} />
                </div>
              </div>

              <div className="mb-4">
                <label className={labelClass} style={{ color: 'var(--text-dim)' }}>Día</label>
                <div className="grid grid-cols-4 gap-2">
                  {DAYS_SHORT.map((d, i) => {
                    const active = day === i
                    return (
                      <button key={i} onClick={() => setDay(i)} aria-pressed={active}
                        className="py-2 rounded-xl font-grotesk text-xs font-bold border-2 transition-all"
                        style={{ background: active ? 'var(--accent)' : 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: active ? 'var(--ink)' : 'var(--text-dim)' }}>
                        {d}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label htmlFor="bl-start" className={labelClass} style={{ color: 'var(--text-dim)' }}>Inicio</label>
                  <input id="bl-start" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label htmlFor="bl-end" className={labelClass} style={{ color: 'var(--text-dim)' }}>Fin</label>
                  <input id="bl-end" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} style={inputStyle} />
                </div>
              </div>

              <div className="mb-4">
                <ColorField value={color} onChange={setColor} />
              </div>

              <div className="mb-5">
                <label htmlFor="bl-note" className={labelClass} style={{ color: 'var(--text-dim)' }}>Nota (opcional)</label>
                <textarea id="bl-note" value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder="Aula, edificio..." style={{ ...inputStyle, resize: 'none' }} />
              </div>

              {error && <p className="font-mono text-[10px] font-bold mb-3" style={{ color: 'var(--event-red)' }}>{error}</p>}

              {block && (
                <button
                  onClick={() => { onDelete(block.id); onClose() }}
                  className="w-full flex items-center justify-center gap-2 py-3 mb-3 rounded-xl font-grotesk font-bold text-sm border-[3px]"
                  style={{ background: 'transparent', borderColor: 'var(--event-red)', color: 'var(--event-red)' }}>
                  <Trash2 size={15} /> Eliminar bloque
                </button>
              )}
              <div className="flex gap-3">
                <button onClick={onClose} className="flex-1 py-3.5 rounded-xl font-grotesk font-bold text-sm border-[3px]" style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-dim)' }}>Cancelar</button>
                <button onClick={handleSave} className="flex-[2] py-3.5 rounded-xl font-display uppercase tracking-wider text-sm border-[3px] shadow-[4px_4px_0_var(--text-primary)]" style={{ background: 'var(--accent)', color: 'var(--ink)', borderColor: 'var(--text-primary)' }}>{block ? 'Guardar' : 'Agregar'}</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function ConfigModal({ open, config, onSave, onClose }: { open: boolean; config: ScheduleConfig; onSave: (patch: Partial<ScheduleConfig>) => void; onClose: () => void }) {
  useModalLock(open, onClose)
  const set = (patch: Partial<ScheduleConfig>) => onSave(patch)

  const setStartHour = (v: number) => set({ startHour: Math.max(0, Math.min(22, v || 0)) })
  const setEndHour = (v: number) => set({ endHour: Math.max(2, Math.min(24, v || 2)) })
  const setShowSaturday = (v: boolean) => set({ showSaturday: v })
  const setShowSunday = (v: boolean) => set({ showSunday: v })

  const startHour = config.startHour
  const endHour = config.endHour
  const showSaturday = config.showSaturday
  const showSunday = config.showSunday

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg-surface2)', border: '2px solid var(--border-strong)', color: 'var(--text-primary)',
    borderRadius: '0.75rem', padding: '10px 12px', width: '100%', fontFamily: 'DM Sans, sans-serif', fontSize: '0.9rem', outline: 'none',
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center">
          <ModalOverlay onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label="Configurar horario" className="relative w-full max-w-sm" style={{ willChange: 'transform' }} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 480, mass: 0.6 }}>
            <div className="rounded-t-3xl md:rounded-2xl p-6 pb-[calc(1.75rem+var(--safe-bottom-inset))] md:pb-6 max-h-[calc(100dvh-var(--safe-top-inset)-0.5rem)] overflow-y-auto border-t-[3px] md:border-[3px] md:shadow-[6px_6px_0_var(--text-primary)]" style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
              <div className="w-12 h-1.5 rounded-full mx-auto mb-5 md:hidden" style={{ background: 'var(--text-primary)' }} />
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-xl uppercase" style={{ color: 'var(--text-primary)' }}>Configurar horario</h2>
                <button onClick={onClose} aria-label="Cerrar" className="w-9 h-9 rounded-xl flex items-center justify-center border-[3px]" style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}><X size={16} strokeWidth={2.5} /></button>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-dim)' }}>Hora inicio</label>
                  <input type="number" min={0} max={22} value={startHour} onChange={e => setStartHour(Number(e.target.value))} style={inputStyle} />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-dim)' }}>Hora fin</label>
                  <input type="number" min={2} max={24} value={endHour} onChange={e => setEndHour(Number(e.target.value))} style={inputStyle} />
                </div>
              </div>
              <div className="space-y-2 mb-5">
                <button onClick={() => setShowSaturday(!showSaturday)} className="w-full flex items-center justify-between p-3 rounded-xl border-2" style={{ background: showSaturday ? 'var(--accent-2)' : 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: showSaturday ? 'var(--ink)' : 'var(--text-dim)' }}>
                  <span className="font-grotesk text-sm font-bold">Mostrar sábado</span><span>{showSaturday ? '✓' : '—'}</span>
                </button>
                <button onClick={() => setShowSunday(!showSunday)} className="w-full flex items-center justify-between p-3 rounded-xl border-2" style={{ background: showSunday ? 'var(--accent-2)' : 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: showSunday ? 'var(--ink)' : 'var(--text-dim)' }}>
                  <span className="font-grotesk text-sm font-bold">Mostrar domingo</span><span>{showSunday ? '✓' : '—'}</span>
                </button>
              </div>
              <div className="flex gap-3">
                <button onClick={onClose} className="flex-[2] py-3 rounded-xl font-display uppercase tracking-wider text-sm border-[3px]" style={{ background: 'var(--accent)', color: 'var(--ink)', borderColor: 'var(--text-primary)' }}>Listo</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function ScheduleView({
  blocks, config, events,
  onAddBlock, onUpdateBlock, onDeleteBlock, onUpdateConfig,
  onAddEvent, onEditEvent, onDeleteEvent,
}: ScheduleViewProps) {
  const [blockModalOpen, setBlockModalOpen] = useState(false)
  const [editingBlock, setEditingBlock] = useState<ScheduleBlock | null>(null)
  const [defaultDay, setDefaultDay] = useState(1)
  const [defaultStart, setDefaultStart] = useState('08:00')
  const [configOpen, setConfigOpen] = useState(false)
  const [eventModalOpen, setEventModalOpen] = useState(false)
  const isMobile = useIsMobile()
  const ROW_H = isMobile ? ROW_H_MOBILE : ROW_H_DESKTOP

  const days = useMemo(() => {
    const list = [1, 2, 3, 4, 5]
    if (config.showSaturday) list.push(6)
    if (config.showSunday) list.push(0) // domingo al final, después del sábado
    return list
  }, [config.showSaturday, config.showSunday])

  const hours = useMemo(() => {
    const list: number[] = []
    for (let h = config.startHour; h < config.endHour; h++) list.push(h)
    return list
  }, [config.startHour, config.endHour])

  const blocksByDay = useMemo(() => {
    const map = new Map<number, ScheduleBlock[]>()
    for (const b of blocks) {
      if (!days.includes(b.day)) continue
      const list = map.get(b.day)
      if (list) list.push(b)
      else map.set(b.day, [b])
    }
    return map
  }, [blocks, days])

  const openAddBlock = useCallback((day: number, start: string) => {
    setEditingBlock(null); setDefaultDay(day); setDefaultStart(start); setBlockModalOpen(true)
  }, [])
  const openEditBlock = useCallback((b: ScheduleBlock) => { setEditingBlock(b); setBlockModalOpen(true) }, [])

  const handleSaveBlock = useCallback((data: Omit<ScheduleBlock, 'id' | 'created' | 'updated'>) => {
    if (editingBlock) onUpdateBlock(editingBlock.id, data)
    else onAddBlock(data)
  }, [editingBlock, onUpdateBlock, onAddBlock])

  const handleSaveEvent = useCallback((data: Omit<KalenEvent, 'id' | 'created' | 'updated'>) => {
    onAddEvent({ ...data, scope: 'schedule' })
    setEventModalOpen(false)
  }, [onAddEvent])

  return (
    <div className="px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <TapeLabel accent="cyan">Horario</TapeLabel>
        <button onClick={() => setConfigOpen(true)} aria-label="Configurar horario"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border-[3px] font-mono text-[10px] font-bold uppercase tracking-wider transition-all"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
          <Settings2 size={13} /> Ajustar
        </button>
      </div>

      <motion.h2 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="font-display text-4xl uppercase tracking-tight leading-none mb-1" style={{ color: 'var(--text-primary)' }}>Horario</motion.h2>
      <p className="font-mono text-xs uppercase tracking-widest mb-5" style={{ color: 'var(--text-dim)' }}>Semana · asignaturas y bloques</p>

      <div className="rounded-2xl border-[3px] p-2 sm:p-3 mb-6" style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', boxShadow: '5px 5px 0 var(--text-primary)' }}>
        {days.length > 5 && (
          <p className="sm:hidden font-mono text-[9px] mb-2 text-center" style={{ color: 'var(--text-dim)' }}>Desliza para ver todos los días →</p>
        )}
        <div className="overflow-x-auto overscroll-x-contain">
          <div style={{ minWidth: 32 + days.length * 64 }}>
            <div className="flex mb-1">
              <div className="w-8 shrink-0 sticky left-0 z-20" style={{ background: 'var(--bg-surface)' }} />
              <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0,1fr))` }}>
                {days.map(d => (
                  <div key={d} className="text-center font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wide py-2" style={{ color: 'var(--text-primary)' }}>{DAYS_SHORT[d]}</div>
                ))}
              </div>
            </div>

            <div className="flex">
              <div className="w-8 shrink-0 sticky left-0 z-20" style={{ height: hours.length * ROW_H, background: 'var(--bg-surface)', boxShadow: '2px 0 0 var(--border)' }}>
                {hours.map((h, i) => (
                  <div key={h} className="absolute left-0 right-1 text-right font-mono text-[9px] sm:text-[10px] font-semibold" style={{ top: i * ROW_H, color: 'var(--text-muted)' }}>{fmtHour(h)}</div>
                ))}
              </div>

              <div className="flex-1 relative" style={{ height: hours.length * ROW_H }}>
                {hours.map((h, i) => (
                  <div key={h} className="absolute left-0 right-0 border-t" style={{ top: i * ROW_H, borderColor: 'var(--border-strong)' }} />
                ))}
                <div className="absolute inset-0 flex">
                  {days.map(d => {
                    const dayBlocks = blocksByDay.get(d) ?? []
                    return (
                      <div key={d} className="relative flex-1 border-l" style={{ borderColor: 'var(--border)' }}>
                        {dayBlocks.map(b => {
                          const startMin = toMinutes(b.startTime) - config.startHour * 60
                          const endMin = toMinutes(b.endTime) - config.startHour * 60
                          const top = (startMin / 60) * ROW_H
                          const height = Math.max(26, ((endMin - startMin) / 60) * ROW_H)
                          const c = getColor(b.color)
                          return (
                            <motion.button key={b.id} whileTap={{ scale: 0.97 }}
                              aria-label={`${b.subject}, ${DAYS_LONG[d]} de ${b.startTime} a ${b.endTime}`}
                              title={[b.subject, b.tutor, `${b.startTime}–${b.endTime}`, b.theory ? `Teoría ${b.theory}` : '', b.practice ? `Práctica ${b.practice}` : '', b.note].filter(Boolean).join(' · ')}
                              style={{ '--event-color': c.text, top, height, zIndex: 1 } as React.CSSProperties}
                              onClick={() => openEditBlock(b)}
                              className="schedule-block absolute left-0.5 right-0.5 sm:left-1 sm:right-1 rounded-md sm:rounded-lg border-2 p-1 sm:p-1.5 text-left overflow-hidden transition-[transform,box-shadow] hover:shadow-[0_0_0_2px_var(--text-primary)]">
                              <p className="font-grotesk text-xs sm:text-[13px] font-bold leading-[1.08] break-words line-clamp-2">{b.subject}</p>
                              {height >= 34 && (
                                <p className="font-mono text-[10px] sm:text-[11px] leading-tight mt-0.5 truncate font-semibold" style={{ opacity: 0.84 }}>
                                  <span className="sm:hidden">{b.startTime}</span>
                                  <span className="hidden sm:inline">{b.startTime}–{b.endTime}{height >= 76 && b.tutor ? ` · ${b.tutor}` : ''}</span>
                                </p>
                              )}
                              {height >= 46 && (b.tutor || b.theory || b.practice) && (
                                <p className="font-mono text-[9px] sm:text-[10px] leading-tight mt-0.5 truncate font-semibold" style={{ opacity: 0.84 }}>
                                  {[b.tutor, b.theory ? `T${b.theory}` : '', b.practice ? `P${b.practice}` : ''].filter(Boolean).join(' · ')}
                                </p>
                              )}
                              {height >= 62 && b.note && (
                                <p className="font-mono text-[9px] sm:text-[10px] leading-tight mt-0.5 line-clamp-1" style={{ opacity: 0.78 }}>
                                  {b.note}
                                </p>
                              )}
                            </motion.button>
                          )
                        })}
                        <button onClick={() => openAddBlock(d, fmtHour(config.startHour))} className="absolute inset-0 z-0" aria-label={`Agregar bloque el ${DAYS_LONG[d]}`} style={{ background: 'transparent' }} />
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <motion.button whileTap={{ scale: 0.97 }} onClick={() => openAddBlock(days[0] ?? 1, fmtHour(config.startHour))}
        className="w-full flex items-center justify-center gap-2 h-12 rounded-2xl mb-8 font-display uppercase tracking-wider text-sm border-[3px] shadow-[4px_4px_0_var(--text-primary)]"
        style={{ background: 'var(--accent-2)', color: 'var(--ink)', borderColor: 'var(--text-primary)' }}>
        <Plus size={18} strokeWidth={3} /> Agregar bloque
      </motion.button>

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <CalendarDays size={16} style={{ color: 'var(--accent)' }} />
          <p className="font-display text-sm uppercase tracking-widest" style={{ color: 'var(--text-primary)' }}>Agenda del horario</p>
        </div>
        <button onClick={() => setEventModalOpen(true)} className="flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
          <Plus size={13} strokeWidth={3} /> Evento
        </button>
      </div>
      <p className="font-mono text-[10px] mb-3" style={{ color: 'var(--text-faint)' }}>Los eventos de esta agenda también aparecen en la agenda global.</p>

      {events.length === 0 ? (
        <div className="text-center py-10 border-[3px] border-dashed rounded-2xl mb-6" style={{ borderColor: 'var(--border-strong)' }}>
          <div className="text-3xl mb-2">📅</div>
          <p className="font-grotesk text-sm font-semibold" style={{ color: 'var(--text-dim)' }}>Sin eventos en el horario.</p>
        </div>
      ) : (
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {events.map((ev, i) => (
            <EventCard key={ev.id} event={ev} index={i} onClick={onEditEvent} onDelete={onDeleteEvent} />
          ))}
        </div>
      )}

      <BlockModal open={blockModalOpen} block={editingBlock} defaultDay={defaultDay} defaultStart={defaultStart} onSave={handleSaveBlock} onDelete={onDeleteBlock} onClose={() => setBlockModalOpen(false)} />
      <ConfigModal open={configOpen} config={config} onSave={onUpdateConfig} onClose={() => setConfigOpen(false)} />
      <EventModal open={eventModalOpen} onSave={handleSaveEvent} onClose={() => setEventModalOpen(false)} />
    </div>
  )
}
