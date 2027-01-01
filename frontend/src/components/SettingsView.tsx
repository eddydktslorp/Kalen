import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, Check, Download, RefreshCw, Trash2, Upload } from 'lucide-react'
import type { KalenEvent, SyncMode } from '@/types'
import { ThemePicker } from '@/components/ThemePicker'
import { AutoStartToggle } from '@/components/AutoStartToggle'
import { MarqueeStrip, BarcodeTag, TapeLabel } from '@/components/collage'
import { downloadYapeQr, getDesktop, getNotificationStatus, openYapeSupport, type UpdateResult } from '@/lib/platform'
import { toDateKey } from '@/lib/utils'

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

const RELEASES_URL = 'https://github.com/eddydktslorp/Kalen/releases/latest'

export function SettingsView({
  events, onClearAll, showToast, syncMode, onSetSyncMode, pendingCount,
  onOpenNotifications, onRequestNotifications, onImportEvents,
}: SettingsViewProps) {
  const [confirmingClear, setConfirmingClear] = useState(false)
  const [notificationStatus, setNotificationStatus] = useState(getNotificationStatus)
  const [update, setUpdate] = useState<UpdateResult | null>(null)
  const [updateBusy, setUpdateBusy] = useState(false)
  const importFileRef = useRef<HTMLInputElement>(null)

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ events, exported: new Date() }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kalen_backup_${toDateKey(new Date())}.json`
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

  const handleOpenYape = () => {
    if (!openYapeSupport()) {
      showToast('Yape no está instalado. Abrimos su página de descarga.', 'info')
    }
  }

  const handleDownloadQr = () => {
    const ok = downloadYapeQr()
    showToast(ok ? 'QR descargado' : 'No se pudo descargar el QR', ok ? 'success' : 'error')
  }

  const handleEnableNotifications = async () => {
    const ok = await onRequestNotifications()
    setNotificationStatus(ok ? 'granted' : getNotificationStatus())
    showToast(ok ? 'Notificaciones activadas' : 'No se pudo activar', ok ? 'success' : 'error')
  }

  const checkUpdates = async () => {
    const desktop = getDesktop()
    if (!desktop?.checkForUpdates) {
      setUpdate({ state: 'unavailable', message: 'La búsqueda automática está disponible en la app de Windows.' })
      return
    }
    setUpdateBusy(true)
    setUpdate(null)
    try {
      setUpdate(await desktop.checkForUpdates())
    } catch {
      setUpdate({ state: 'error', message: 'No se pudo consultar GitHub Releases.' })
    } finally {
      setUpdateBusy(false)
    }
  }

  const downloadUpdate = async () => {
    const desktop = getDesktop()
    if (!desktop?.downloadUpdate) return
    setUpdateBusy(true)
    try {
      const result = await desktop.downloadUpdate()
      setUpdate(previous => ({ ...result, version: previous?.version }))
    } catch {
      setUpdate({ state: 'error', message: 'No se pudo descargar la actualización.' })
    } finally {
      setUpdateBusy(false)
    }
  }

  const installUpdate = async () => {
    const desktop = getDesktop()
    if (!desktop?.installUpdate) return
    setUpdateBusy(true)
    try {
      const result = await desktop.installUpdate()
      setUpdate(previous => ({ ...result, version: previous?.version }))
    } catch {
      setUpdate({ state: 'error', message: 'No se pudo iniciar la instalación.' })
    } finally {
      setUpdateBusy(false)
    }
  }

  const updateMessage = update?.state === 'available'
    ? `Nueva versión ${update.version} disponible.`
    : update?.state === 'current'
      ? 'Ya tienes la última versión.'
      : update?.state === 'downloaded'
        ? 'Actualización descargada. Reinicia para instalarla.'
        : update?.state === 'installing'
          ? 'Reiniciando para instalar…'
          : update?.state === 'error' || update?.state === 'unavailable'
            ? update.message || 'Actualización no disponible.'
            : 'Consulta GitHub Releases y te avisa antes de descargar.'

  const info = [
    { label: 'Versión', value: 'v1.1.0' },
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

          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2 mt-5" style={{ color: 'var(--text-dim)' }}>Actualizaciones</p>
          <div className="rounded-2xl border-[3px] p-4 mb-2" style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-grotesk text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Aplicación de escritorio</p>
                <p className="font-mono text-[10px] leading-relaxed mt-1" style={{ color: 'var(--text-dim)' }}>{updateMessage}</p>
              </div>
              {!!getDesktop()?.checkForUpdates && (
                <button type="button" onClick={() => void checkUpdates()} disabled={updateBusy}
                  aria-label="Buscar actualizaciones"
                  className="shrink-0 min-h-[44px] inline-flex items-center gap-2 rounded-xl border-2 px-3 font-grotesk text-xs font-bold disabled:opacity-60"
                  style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                  <RefreshCw size={14} className={updateBusy ? 'animate-spin' : ''} />
                  {updateBusy ? 'Consultando…' : 'Buscar'}
                </button>
              )}
            </div>
            {update?.state === 'available' && (
              <button type="button" onClick={() => void downloadUpdate()} disabled={updateBusy}
                className="w-full min-h-[44px] mt-3 rounded-xl border-2 px-3 font-grotesk text-xs font-bold disabled:opacity-60"
                style={{ background: 'var(--accent-2)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                Descargar e instalar
              </button>
            )}
            {update?.state === 'downloaded' && (
              <button type="button" onClick={() => void installUpdate()} disabled={updateBusy}
                className="w-full min-h-[44px] mt-3 rounded-xl border-2 px-3 font-grotesk text-xs font-bold disabled:opacity-60"
                style={{ background: 'var(--accent-2)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                Reiniciar e instalar
              </button>
            )}
            {!getDesktop()?.checkForUpdates && (
              <a href={RELEASES_URL} target="_blank" rel="noreferrer"
                className="inline-block mt-2 font-mono text-[10px] font-bold underline" style={{ color: 'var(--accent-2)' }}>
                Ver última versión en GitHub
              </a>
            )}
          </div>

          <p id="apoyo-title" className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2 mt-5" style={{ color: 'var(--text-dim)' }}>Apoyo</p>
          <section aria-labelledby="apoyo-title" className="rounded-2xl border-[3px] p-4" style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-grotesk text-sm font-bold" style={{ color: 'var(--text-primary)' }}>¿Te sirve Kalen?</p>
              <a href="https://ko-fi.com/eddydktslorp" target="_blank" rel="noreferrer"
                className="inline-flex min-h-[40px] items-center rounded-xl border-2 px-3 font-grotesk text-xs font-bold hover:underline"
                style={{ background: 'var(--accent-3)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                Invitar un Ko-fi
              </a>
            </div>
            <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <img src="/support/yape-qr.png" alt="Código QR para apoyar a Kalen por Yape" width={128} height={128}
                className="h-32 w-32 shrink-0 rounded-xl bg-white p-2" />
              <div className="min-w-0">
                <p className="font-grotesk text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Yape</p>
                <p className="font-mono text-[10px] leading-relaxed mt-1" style={{ color: 'var(--text-dim)' }}>
                  {getDesktop()?.isDesktop
                    ? 'Escanea el QR o descárgalo para compartirlo.'
                    : 'Escanea el QR o ábrelo directamente en Yape.'}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {!getDesktop()?.isDesktop && (
                    <button type="button" onClick={handleOpenYape}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 px-3 font-grotesk text-xs font-bold"
                      style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                      Abrir en Yape
                    </button>
                  )}
                  <button type="button" onClick={handleDownloadQr} aria-label="Descargar QR de Yape"
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 px-3 font-grotesk text-xs font-bold"
                    style={{ background: 'var(--accent-2)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                    <Download size={14} />
                    Descargar QR
                  </button>
                </div>
              </div>
            </div>
            <p className="font-mono text-[9px] leading-relaxed mt-3" style={{ color: 'var(--text-dim)' }}>Kalen no procesa pagos: Ko-fi y Yape se abren en su propia app o web.</p>
          </section>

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

      <div className="px-4 mt-6 text-center studio-ui">
        <p className="font-display text-5xl uppercase tracking-tight text-outline" style={{ color: 'transparent' }}>Kalen</p>
        <p className="font-mono text-[10px] uppercase tracking-widest mt-2" style={{ color: 'var(--text-dim)' }}>Calendario académico personal</p>
        <p className="font-mono text-[10px] tracking-wider mt-1" style={{ color: 'var(--text-dim)' }}>
          <a href="https://github.com/eddydktslorp" target="_blank" rel="noreferrer" className="underline decoration-dotted hover:text-[var(--accent-2)]">Por eddydktslorp</a>
        </p>
        <p className="font-mono text-[9px] tracking-wider mt-1" style={{ color: 'var(--text-faint)' }}>Diseño Studio · tokens studio.css</p>
      </div>
    </div>
  )
}
