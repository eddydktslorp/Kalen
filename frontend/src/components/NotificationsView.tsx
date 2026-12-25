import { ArrowLeft, Bell, Check, Save, X } from 'lucide-react'
import type { PendingChangeItem } from '@/types'

interface NotificationsViewProps {
  pendingItems: PendingChangeItem[]
  onAccept: (keys: string[]) => void
  onDiscard: (keys: string[]) => void
  onBack: () => void
}

const DOMAIN_LABEL = { events: 'Evento', periods: 'Período', schedule: 'Horario' } as const

export function NotificationsView({ pendingItems, onAccept, onDiscard, onBack }: NotificationsViewProps) {
  const allKeys = pendingItems.map(item => item.key)

  return (
    <div className="px-4 py-5">
      <div className="flex items-center gap-3 mb-5">
        <button type="button" onClick={onBack} aria-label="Volver"
          className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center border-[3px]"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
          <ArrowLeft size={17} strokeWidth={2.5} />
        </button>
        <div className="min-w-0">
          <h2 className="font-display text-3xl uppercase tracking-tight leading-none" style={{ color: 'var(--text-primary)' }}>Notificaciones</h2>
          <p className="font-mono text-[10px] uppercase tracking-widest mt-1" style={{ color: 'var(--text-dim)' }}>Cambios que esperan tu decisión</p>
        </div>
      </div>

      {pendingItems.length === 0 ? (
        <div className="rounded-2xl border-[3px] border-dashed px-4 py-12 text-center" style={{ borderColor: 'var(--border-strong)' }}>
          <Bell size={28} className="mx-auto mb-3" style={{ color: 'var(--text-faint)' }} />
          <p className="font-grotesk text-sm font-bold" style={{ color: 'var(--text-dim)' }}>No hay cambios pendientes</p>
          <p className="font-mono text-[10px] mt-1" style={{ color: 'var(--text-faint)' }}>Las solicitudes de otros dispositivos aparecerán aquí.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
              {pendingItems.length} solicitud{pendingItems.length !== 1 ? 'es' : ''}
            </p>
            {pendingItems.length > 1 && (
              <button type="button" onClick={() => onAccept(allKeys)}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl border-2 font-grotesk text-xs font-bold"
                style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                <Check size={13} strokeWidth={3} /> Guardar todo
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {pendingItems.map(item => (
              <article key={item.key} className="rounded-2xl border-[3px] p-3.5"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', boxShadow: '3px 3px 0 var(--text-primary)' }}>
                <div className="flex items-start gap-2.5">
                  <span className="w-8 h-8 shrink-0 rounded-xl flex items-center justify-center border-2"
                    style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--accent)' }}>
                    <Bell size={14} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className="font-mono text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border"
                      style={{ color: 'var(--text-dim)', borderColor: 'var(--border-strong)' }}>
                      {DOMAIN_LABEL[item.domain]}
                    </span>
                    <h3 className="font-grotesk text-sm font-bold leading-snug mt-1.5 break-words"
                      style={{ color: item.kind === 'delete' ? 'var(--event-red)' : 'var(--text-primary)' }}>
                      {item.label}
                    </h3>
                    {item.detail && <p className="font-mono text-[10px] mt-1 break-words" style={{ color: 'var(--text-dim)' }}>{item.detail}</p>}
                  </div>
                </div>

                <div className="flex gap-2 mt-3">
                  <button type="button" onClick={() => onDiscard([item.key])}
                    aria-label={`Descartar ${item.label}`}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border-2 font-grotesk text-xs font-bold"
                    style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-dim)' }}>
                    <X size={13} strokeWidth={2.5} /> Descartar
                  </button>
                  <button type="button" onClick={() => onAccept([item.key])}
                    aria-label={`Guardar ${item.label}`}
                    className="flex-[1.35] min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border-2 font-grotesk text-xs font-bold"
                    style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                    <Save size={13} strokeWidth={2.5} /> Guardar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
