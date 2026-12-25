import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, Check, Download, Trash2, Upload } from 'lucide-react'
import type { KalenEvent, SyncMode } from '@/types'
import { ThemePicker } from '@/components/ThemePicker'
import { AutoStartToggle } from '@/components/AutoStartToggle'
import { MarqueeStrip, BarcodeTag, TapeLabel } from '@/components/collage'
import { getNotificationStatus } from '@/lib/platform'

interface SettingsViewProps {
  events: KalenEvent[]
  onClearAll: () => void
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void
  syncMode: SyncMode
  onSetSyncMode: (mode: SyncMode) => void
  pendingCount: number
  onOpenNotifications: () => void
  onRequestNotifications: () => Promise<boolean>
  onImportEvents: (rawEvents: unknown[]) => { imported: number; skipped: number }
}

function Row({ label, sub, onClick, danger, right }: { label: string; sub?: string; onClick?: () => void; danger?: boolean; right?: React.ReactNode }) {
  return (
    <button onClick={onClick} className="w-full flex items-center justify-between p-4 rounded-2xl mb-2 text-left transition-all border-[3px] shadow-[4px_4px_0_var(--text-primary)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2"
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
      <div className="min-w-0 flex-1 pr-2">
        <p className="font-grotesk text-sm font-bold" style={{ color: danger ? 'var(--event-red)' : 'var(--text-primary)' }}>{label}</p>
        {sub && <p className="font-mono text-[10px] mt-0.5 uppercase tracking-wider" style={{ color: 'var(--text-dim)' }}>{sub}</p>}
      </div>
      {right || <span style={{ color: 'var(--text-dim)' }} className="text-xs">→</span>}
    </button>
  )
}

const CHANGE_MODES: { id: SyncMode; label: string; sub: string }[] = [
  { id: 'auto', label: 'Guardar automáticamente', sub: 'Los cambios de otros equipos se aplican solos.' },
  { id: 'manual', label: 'Preguntar', sub: 'Cada cambio llega a Notificaciones para guardarlo o descartarlo.' },
  { id: 'paused', label: 'Desactivado', sub: 'No se aceptan cambios entrantes; tus cambios locales sí se envían.' },
]

export function SettingsView({
  events, onClearAll, showToast, syncMode, onSetSyncMode, pendingCount,
  onOpenNotifications, onRequestNotifications, onImportEvents,
}: SettingsViewProps) {
  const [confirmingClear, setConfirmingClear] = useState(false)
  const [notificationStatus, setNotificationStatus] = useState(getNotificationStatus)
  const importFileRef = useRef<HTMLInputElement>(null)

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ events, exported: new Date() }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kalen_backup_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('📦 Exportado correctamente', 'success')
  }

  const handleClear = () => {
    if (!confirmingClear) { setConfirmingClear(true); return }
    onClearAll()
    setConfirmingClear(false)
    showToast('🗑️ Eventos eliminados', 'info')
  }

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.events) ? parsed.events : null
      if (!list) throw new Error('formato')
      const result = onImportEvents(list)
      if (result.imported === 0) {
        showToast(result.skipped > 0 ? 'No se encontraron eventos válidos' : 'El archivo está vacío', 'error')
      } else {
        showToast(`📥 ${result.imported} evento${result.imported !== 1 ? 's' : ''} importado${result.imported !== 1 ? 's' : ''}${result.skipped ? ` · ${result.skipped} omitido${result.skipped !== 1 ? 's' : ''}` : ''}`, 'success')
      }
    } catch {
      showToast('El archivo no contiene un respaldo JSON válido', 'error')
    }
  }

  const handleEnableNotifications = async () => {
    const ok = await onRequestNotifications()
    setNotificationStatus(ok ? 'granted' : getNotificationStatus())
    showToast(ok ? 'Notificaciones activadas' : 'No se pudo activar', ok ? 'success' : 'error')
  }

  const info = [
    { label: 'Versión', value: 'v1.0.0' },
    { label: 'Eventos', value: `${events.length}` },
    { label: 'Almacenamiento', value: 'Local' },
  ]

  return (
    <div className="py-6">
      <div className="px-4 flex items-center justify-between mb-4">
        <TapeLabel accent="acid">Ajustes</TapeLabel>
        <BarcodeTag label="KALEN-CFG" />
      </div>

      <div className="px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="font-display text-4xl uppercase tracking-tight leading-none mb-5" style={{ color: 'var(--text-primary)' }}>Ajustes</h2>

          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text-dim)' }}>Apariencia</p>
          <div className="mb-6">
            <ThemePicker />
          </div>

          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-dim)' }}>Cambios y notificaciones</p>
          <div className="space-y-2 mb-3">
            {CHANGE_MODES.map(mode => {
              const active = syncMode === mode.id
              return (
                <button key={mode.id} type="button" onClick={() => onSetSyncMode(mode.id)} aria-pressed={active}
                  className="w-full flex items-start gap-3 p-3 rounded-2xl border-[3px] text-left"
                  style={{ background: active ? 'var(--accent)' : 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: active ? 'var(--ink)' : 'var(--text-primary)' }}>
                  <span className="w-5 h-5 shrink-0 rounded-md border-2 flex items-center justify-center mt-0.5"
                    style={{ borderColor: 'var(--text-primary)', background: active ? 'var(--ink)' : 'transparent', color: 'var(--accent)' }}>
                    {active && <Check size={12} strokeWidth={3.5} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-grotesk text-sm font-bold">{mode.label}</span>
                    <span className="block font-mono text-[10px] leading-relaxed mt-0.5 opacity-80">{mode.sub}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <Row
            label={pendingCount > 0 ? `Notificaciones pendientes (${pendingCount})` : 'Centro de notificaciones'}
            sub={pendingCount > 0 ? 'Hay cambios esperando tu decisión' : 'No hay cambios pendientes'}
            onClick={onOpenNotifications}
            right={<Bell size={16} style={{ color: pendingCount > 0 ? 'var(--accent)' : 'var(--text-dim)' }} />}
          />
          {notificationStatus !== 'granted' && notificationStatus !== 'unsupported' && (
            <button type="button" onClick={() => void handleEnableNotifications()}
              className="w-full min-h-[44px] mb-2 rounded-xl border-2 font-grotesk text-xs font-bold"
              style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
              Activar notificaciones del sistema
            </button>
          )}

          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-dim)' }}>Información</p>
          <div className="grid grid-cols-3 gap-2 mb-2">
            {info.map(({ label, value }, i) => (
              <div key={i} className="min-w-0 rounded-2xl p-2 sm:p-3 border-[3px] text-center" style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
                <p className="font-display text-sm sm:text-xl leading-none break-words" style={{ color: 'var(--accent)' }}>{value}</p>
                <p className="font-mono text-[8px] sm:text-[9px] uppercase tracking-wide sm:tracking-wider mt-1 break-words" style={{ color: 'var(--text-dim)' }}>{label}</p>
              </div>
            ))}
          </div>

          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2 mt-5" style={{ color: 'var(--text-dim)' }}>Sistema</p>
          <AutoStartToggle />

          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2 mt-5" style={{ color: 'var(--text-dim)' }}>Datos</p>
          <Row label="Exportar eventos" sub="JSON con todos tus eventos" onClick={exportData} right={<Download size={16} style={{ color: 'var(--text-primary)' }} />} />
          <Row label="Importar eventos" sub="Añade o actualiza desde un respaldo JSON" onClick={() => importFileRef.current?.click()} right={<Upload size={16} style={{ color: 'var(--text-primary)' }} />} />
          <input ref={importFileRef} type="file" accept="application/json,.json" className="hidden" onChange={event => void handleImportFile(event)} />
          <Row
            label={confirmingClear ? '¿Confirmar borrado?' : 'Borrar todos los eventos'}
            sub={confirmingClear ? 'Pulsa de nuevo para confirmar' : 'Esta acción no se puede deshacer'}
            onClick={handleClear}
            danger
            right={<Trash2 size={16} style={{ color: 'var(--event-red)' }} />}
          />
        </motion.div>
      </div>

      <div className="mt-6">
        <MarqueeStrip text="KALEN · SIN ANUNCIOS · SIN CUENTA · SIN INTERNET" reverse />
      </div>

      <div className="px-4 mt-6 text-center">
        <p className="font-display text-5xl uppercase tracking-tight text-outline" style={{ color: 'transparent' }}>Kalen</p>
        <p className="font-mono text-[10px] uppercase tracking-widest mt-2" style={{ color: 'var(--text-dim)' }}>Calendario académico personal</p>
        <p className="font-mono text-[10px] tracking-wider mt-1" style={{ color: 'var(--text-dim)' }}>Por eddydktslorp</p>
      </div>
    </div>
  )
}
