import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Pencil, Trash2, X, CalendarClock, ChevronUp, ChevronDown, Eye, EyeOff } from 'lucide-react'
import type { KalenPeriod, PeriodUnit, BreakdownField, CountdownUnit } from '@/types'
import { computeEndDate, getPeriodBreakdown, getPeriodProgress, getCountdownText, DEFAULT_FIELDS, DEFAULT_COUNTDOWN_UNIT } from '@/store/usePeriods'
import { toDateKey } from '@/lib/utils'
import { ModalOverlay } from '@/components/ModalOverlay'
import { useModalLock } from '@/hooks/useModalLock'

interface PeriodCardProps {
  periods: KalenPeriod[]
  onAdd: (data: Omit<KalenPeriod, 'id' | 'created' | 'updated'>) => void
  onUpdate: (id: string, data: Partial<Omit<KalenPeriod, 'id' | 'created'>>) => void
  onDelete: (id: string) => void
}

const DURATION_UNITS: { id: PeriodUnit; label: string }[] = [
  { id: 'days',   label: 'Días' },
  { id: 'weeks',  label: 'Semanas' },
  { id: 'months', label: 'Meses' },
  { id: 'exact',  label: 'Fecha exacta' },
]

const FIELD_META: Record<BreakdownField, { label: string }> = {
  week:  { label: 'Semana' },
  day:   { label: 'Día' },
  month: { label: 'Mes' },
  year:  { label: 'Año' },
}

const COUNTDOWN_UNITS: { id: CountdownUnit; label: string }[] = [
  { id: 'hours',  label: 'Horas' },
  { id: 'days',   label: 'Días' },
  { id: 'weeks',  label: 'Semanas' },
  { id: 'months', label: 'Meses' },
  { id: 'years',  label: 'Años' },
]

// ---- Modal de creación/edición ----
interface PeriodModalProps {
  open: boolean
  period: KalenPeriod | null
  onSave: (data: Omit<KalenPeriod, 'id' | 'created' | 'updated'>) => void
  onClose: () => void
}

function PeriodModal({ open, period, onSave, onClose }: PeriodModalProps) {
  const [title, setTitle] = useState('')
  const [start, setStart] = useState(toDateKey(new Date()))
  const [unit, setUnit] = useState<PeriodUnit>('weeks')
  const [amount, setAmount] = useState('16')
  const [endExact, setEndExact] = useState(toDateKey(new Date()))
  const [fields, setFields] = useState<BreakdownField[]>(DEFAULT_FIELDS)
  const [countdownUnit, setCountdownUnit] = useState<CountdownUnit>(DEFAULT_COUNTDOWN_UNIT)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    if (period) {
      setTitle(period.title)
      setStart(period.start)
      setUnit(period.unit)
      setEndExact(period.end)
      setAmount('')
      setFields(period.fields ?? DEFAULT_FIELDS)
      setCountdownUnit(period.countdownUnit ?? DEFAULT_COUNTDOWN_UNIT)
    } else {
      setTitle('')
      setStart(toDateKey(new Date()))
      setUnit('weeks')
      setAmount('16')
      setEndExact(toDateKey(new Date()))
      setFields(DEFAULT_FIELDS)
      setCountdownUnit(DEFAULT_COUNTDOWN_UNIT)
    }
    setError('')
  }, [open, period])

  useModalLock(open, onClose)

  const toggleField = (f: BreakdownField) => {
    setFields(prev => prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f])
  }
  const moveField = (f: BreakdownField, dir: -1 | 1) => {
    setFields(prev => {
      const i = prev.indexOf(f)
      if (i < 0) return prev
      const j = i + dir
      if (j < 0 || j >= prev.length) return prev
      const next = [...prev]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }

  const handleSave = () => {
    if (!title.trim()) { setError('Ponle un nombre'); return }
    if (!start) { setError('Elige una fecha de inicio'); return }
    let end: string
    if (unit === 'exact') {
      if (!endExact) { setError('Elige una fecha de fin'); return }
      end = endExact
    } else {
      const n = Number(amount)
      if (!Number.isFinite(n) || n <= 0) { setError('Escribe una duración válida'); return }
      end = computeEndDate(start, unit, n)
    }
    if (new Date(end + 'T12:00') < new Date(start + 'T12:00')) {
      setError('La fecha de fin debe ser posterior al inicio'); return
    }
    onSave({ title: title.trim(), start, end, unit, fields, countdownUnit })
    onClose()
  }

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg-surface2)', border: '2px solid var(--border-strong)', color: 'var(--text-primary)',
    borderRadius: '0.75rem', padding: '12px 14px', width: '100%', fontFamily: 'DM Sans, sans-serif',
    fontSize: '0.92rem', outline: 'none', caretColor: 'var(--accent)',
  }
  const labelClass = 'block font-mono text-[10px] font-bold uppercase tracking-widest mb-2'
  const chipBase = 'py-2 px-1.5 rounded-xl font-grotesk text-[10px] sm:text-xs font-bold leading-tight transition-all border-2 focus-visible:outline-none focus-visible:ring-2'

  const hiddenFields = (['day', 'week', 'month', 'year'] as BreakdownField[]).filter(f => !fields.includes(f))

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center">
          <ModalOverlay onClick={onClose} />

          <motion.div
            role="dialog" aria-modal="true" aria-label={period ? 'Editar período' : 'Nuevo período'}
            className="relative w-full max-w-lg md:w-[30rem]"
            style={{ willChange: 'transform' }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 480, mass: 0.6 }}>
            <div className="rounded-t-3xl md:rounded-2xl p-6 pb-[calc(1.75rem+var(--safe-bottom-inset))] md:pb-6 max-h-[calc(100dvh-var(--safe-top-inset)-0.5rem)] overflow-y-auto border-t-[3px] md:border-[3px] md:shadow-[6px_6px_0_var(--text-primary)]"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
              <div className="w-12 h-1.5 rounded-full mx-auto mb-6 md:hidden" style={{ background: 'var(--text-primary)' }} />
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl uppercase tracking-tight" style={{ color: 'var(--text-primary)' }}>{period ? 'Editar' : 'Nuevo'}</h2>
                <button onClick={onClose} aria-label="Cerrar" className="w-9 h-9 rounded-xl flex items-center justify-center border-[3px]" style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}><X size={16} strokeWidth={2.5} /></button>
              </div>

              {/* Nombre */}
              <div className="mb-4">
                <label htmlFor="p-title" className={labelClass} style={{ color: 'var(--text-dim)' }}>Nombre</label>
                <input id="p-title" autoFocus value={title} onChange={e => setTitle(e.target.value)}
                  placeholder="Ej: Semestre académico" style={inputStyle} />
              </div>

              {/* Inicio */}
              <div className="mb-4">
                <label htmlFor="p-start" className={labelClass} style={{ color: 'var(--text-dim)' }}>Fecha de inicio</label>
                <input id="p-start" type="date" value={start} onChange={e => setStart(e.target.value)} style={inputStyle} />
              </div>

              {/* Duración */}
              <div className="mb-4">
                <label className={labelClass} style={{ color: 'var(--text-dim)' }}>Duración</label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {DURATION_UNITS.map(u => {
                    const active = unit === u.id
                    return (
                      <button key={u.id} onClick={() => setUnit(u.id)} aria-pressed={active}
                        className={chipBase}
                        style={{ background: active ? 'var(--accent)' : 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: active ? 'var(--ink)' : 'var(--text-dim)' }}>
                        {u.label}
                      </button>
                    )
                  })}
                </div>
                {unit === 'exact' ? (
                  <input type="date" value={endExact} onChange={e => setEndExact(e.target.value)} style={inputStyle} />
                ) : (
                  <div className="flex items-center gap-2">
                    <input type="number" min={1} value={amount} onChange={e => setAmount(e.target.value)}
                      style={{ ...inputStyle, width: '90px' }} />
                    <span className="font-grotesk text-sm font-semibold" style={{ color: 'var(--text-dim)' }}>
                      {unit === 'days' ? 'días' : unit === 'weeks' ? 'semanas' : 'meses'}
                    </span>
                  </div>
                )}
              </div>

              {/* Contador restante: unidad */}
              <div className="mb-4">
                <label className={labelClass} style={{ color: 'var(--text-dim)' }}>Mostrar el tiempo restante en</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {COUNTDOWN_UNITS.map(u => {
                    const active = countdownUnit === u.id
                    return (
                      <button key={u.id} onClick={() => setCountdownUnit(u.id)} aria-pressed={active}
                        className="py-2 px-1 rounded-xl font-grotesk text-[10px] sm:text-[11px] font-bold leading-tight transition-all border-2 focus-visible:outline-none focus-visible:ring-2"
                        style={{ background: active ? 'var(--accent-2)' : 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: active ? 'var(--ink)' : 'var(--text-dim)' }}>
                        {u.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Campos del desglose: visibilidad y orden */}
              <div className="mb-4">
                <label className={labelClass} style={{ color: 'var(--text-dim)' }}>Datos visibles en la tarjeta</label>
                <p className="font-mono text-[10px] mb-2 leading-relaxed" style={{ color: 'var(--text-faint)' }}>
                  Toca para mostrar u ocultar. Usa las flechas para cambiar el orden.
                </p>

                {hiddenFields.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {hiddenFields.map(f => (
                      <button key={f} onClick={() => toggleField(f)} aria-label={`Mostrar ${FIELD_META[f].label}`}
                        className="flex items-center gap-1.5 py-2 px-3 rounded-xl font-grotesk text-xs font-bold border-2 border-dashed transition-all"
                        style={{ borderColor: 'var(--border-strong)', color: 'var(--text-dim)', background: 'transparent' }}>
                        <EyeOff size={13} /> {FIELD_META[f].label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  {fields.length === 0 && (
                    <p className="font-mono text-[10px] py-2" style={{ color: 'var(--text-faint)' }}>Sin datos visibles (solo título y contador).</p>
                  )}
                  {fields.map((f, idx) => (
                    <div key={f}
                      className="flex items-center gap-2 p-2 rounded-xl border-2"
                      style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)' }}>
                      <span className="font-mono text-[10px] font-bold w-5 text-center" style={{ color: 'var(--accent)' }}>{idx + 1}</span>
                      <span className="flex-1 font-grotesk text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{FIELD_META[f].label}</span>
                      <button onClick={() => moveField(f, -1)} disabled={idx === 0} aria-label={`Subir ${FIELD_META[f].label}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center border-2 disabled:opacity-25"
                        style={{ borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
                        <ChevronUp size={14} strokeWidth={2.5} />
                      </button>
                      <button onClick={() => moveField(f, 1)} disabled={idx === fields.length - 1} aria-label={`Bajar ${FIELD_META[f].label}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center border-2 disabled:opacity-25"
                        style={{ borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
                        <ChevronDown size={14} strokeWidth={2.5} />
                      </button>
                      <button onClick={() => toggleField(f)} aria-label={`Ocultar ${FIELD_META[f].label}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{ color: 'var(--text-dim)' }}>
                        <Eye size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {error && <p className="font-mono text-[10px] font-bold mb-3" style={{ color: 'var(--event-red)' }}>{error}</p>}

              <div className="flex gap-3">
                <button onClick={onClose} className="flex-1 py-3.5 rounded-xl font-grotesk font-bold text-sm border-[3px]"
                  style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-dim)' }}>
                  Cancelar
                </button>
                <button onClick={handleSave} className="flex-[2] py-3.5 rounded-xl font-display uppercase tracking-wider text-sm border-[3px] shadow-[4px_4px_0_var(--text-primary)]"
                  style={{ background: 'var(--accent)', color: 'var(--ink)', borderColor: 'var(--text-primary)' }}>
                  {period ? 'Guardar' : 'Agregar'}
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

// ---- Tarjeta individual con contador ----
function PeriodItem({ period, onEdit, onDelete }: { period: KalenPeriod; onEdit: () => void; onDelete: () => void }) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60_000)
    return () => clearInterval(id)
  }, [])

  const progress = getPeriodProgress(period)
  const breakdown = getPeriodBreakdown(period)
  const statusText = getCountdownText(period)

  const breakdownParts = (period.fields ?? DEFAULT_FIELDS).map(f => {
    const value = f === 'week' ? breakdown.week
      : f === 'day' ? breakdown.day
      : f === 'month' ? breakdown.month
      : breakdown.year
    return `${FIELD_META[f].label} ${value}`
  })
  // El desglose solo tiene sentido una vez iniciado el período.
  const showBreakdown = breakdownParts.length > 0 && !progress.isFuture && !progress.isPast

  return (
    <div
      className="relative rounded-2xl border-[3px] p-4 mb-3 shadow-[5px_5px_0_var(--text-primary)] flex flex-col gap-2"
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarClock size={16} style={{ color: 'var(--accent)' }} className="shrink-0" />
          <p className="font-grotesk font-bold text-base truncate" style={{ color: 'var(--text-primary)' }}>{period.title}</p>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0 -mr-1 -mt-1">
          <button onClick={onEdit} aria-label="Editar período" className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[color:var(--bg-surface2)]" style={{ color: 'var(--text-dim)' }}>
            <Pencil size={14} />
          </button>
          <button onClick={onDelete} aria-label="Eliminar período" className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[color:var(--bg-surface2)]" style={{ color: 'var(--text-dim)' }}>
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {showBreakdown && (
        <p className="font-mono text-[11px] uppercase tracking-wider leading-relaxed" style={{ color: 'var(--accent)' }}>
          {breakdownParts.join(' · ')}
        </p>
      )}

      <p className="font-grotesk text-sm font-semibold leading-snug" style={{ color: progress.isPast ? 'var(--text-dim)' : 'var(--text-primary)' }}>
        {statusText}
      </p>

      <div className="h-2 rounded-full overflow-hidden border-2" style={{ borderColor: 'var(--text-primary)', background: 'var(--bg-surface2)' }}>
        <motion.div
          initial={{ scaleX: 0 }} animate={{ scaleX: progress.progress }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="h-full origin-left"
          style={{ background: progress.isPast ? 'var(--text-dim)' : 'var(--accent)' }}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>{period.start}</span>
        <span className="font-mono text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>{Math.round(progress.progress * 100)}%</span>
        <span className="font-mono text-[9px] uppercase tracking-wider" style={{ color: 'var(--text-faint)' }}>{period.end}</span>
      </div>
    </div>
  )
}

// ---- Bloque completo para Home ----
export function PeriodCard({ periods, onAdd, onUpdate, onDelete }: PeriodCardProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<KalenPeriod | null>(null)

  const openAdd = () => { setEditing(null); setModalOpen(true) }
  const openEdit = (p: KalenPeriod) => { setEditing(p); setModalOpen(true) }
  const handleSave = (data: Omit<KalenPeriod, 'id' | 'created' | 'updated'>) => {
    if (editing) onUpdate(editing.id, data)
    else onAdd(data)
  }

  return (
    <section className="px-4 py-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="font-display text-sm uppercase tracking-widest" style={{ color: 'var(--text-primary)' }}>Períodos</p>
        <button onClick={openAdd} aria-label="Agregar período"
          className="h-11 px-4 rounded-xl flex items-center gap-1.5 justify-center border-[3px] transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-[3px_3px_0_var(--text-primary)]"
          style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
          <Plus size={16} strokeWidth={3} />
          <span className="font-display text-xs uppercase tracking-wider">Nuevo</span>
        </button>
      </div>

      {periods.length === 0 ? (
        <div className="text-center py-6 border-[3px] border-dashed rounded-2xl" style={{ borderColor: 'var(--border-strong)' }}>
          <p className="font-grotesk text-sm font-semibold" style={{ color: 'var(--text-dim)' }}>Sin períodos activos</p>
          <p className="font-mono text-[10px] mt-1" style={{ color: 'var(--text-faint)' }}>Agrega un semestre o curso para contar los días</p>
        </div>
      ) : (
        periods.map(p => (
          <PeriodItem key={p.id} period={p} onEdit={() => openEdit(p)} onDelete={() => onDelete(p.id)} />
        ))
      )}

      <PeriodModal open={modalOpen} period={editing} onSave={handleSave} onClose={() => setModalOpen(false)} />
    </section>
  )
}
