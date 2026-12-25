import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Wifi, WifiOff, RefreshCw, Copy, CheckCircle2, Search, Bell, BellOff,
  Radar, Server, Check, KeyRound, Link2, ArrowRight,
} from 'lucide-react'
import type {
  DiscoveredServer, PendingChangeItem, SyncState,
} from '@/types'
import type { TestConnectionResult } from '@/hooks/useSyncSettings'
import { getDesktopLanUrl, getNotificationStatus } from '@/lib/platform'

interface SyncViewProps {
  sync: SyncState
  owner: { isOwner: boolean; pin: string; paired: boolean; loaded: boolean }
  hasToken: boolean
  onSetServerUrl: (url: string) => { ok: boolean; error?: string }
  onSelectServer: (server: DiscoveredServer) => void
  onTestConnection: () => Promise<TestConnectionResult>
  onSyncNow: () => Promise<void>
  onOpenNotifications: () => void
  onApplyPending: (selectedKeys: string[]) => void
  pendingItems: PendingChangeItem[]
  pendingCount: number
  onDiscover: () => void
  onCancelDiscovery: () => void
  onPair: (pin: string) => Promise<{ ok: boolean; error?: string }>
  onUnpair: () => Promise<{ ok: boolean; error?: string }>
  onRequestNotifications: () => Promise<boolean>
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void
}

const DOMAIN_LABEL = { events: 'Evento', periods: 'Período', schedule: 'Horario' } as const

export function SyncView({
  sync, owner, hasToken, onSetServerUrl, onSelectServer, onTestConnection, onSyncNow, onOpenNotifications,
  onApplyPending, pendingItems, pendingCount, onDiscover, onCancelDiscovery, onPair,
  onUnpair, onRequestNotifications, showToast,
}: SyncViewProps) {
  const [urlInput, setUrlInput] = useState(sync.serverUrl)
  const [testing, setTesting] = useState(false)
  const [unpairing, setUnpairing] = useState(false)
  const [manualSyncing, setManualSyncing] = useState(false)
  const [copied, setCopied] = useState('')
  const [pin, setPin] = useState('')
  const [pairing, setPairing] = useState(false)
  const [editingPair, setEditingPair] = useState(false)
  const [showManual, setShowManual] = useState(false)
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(getNotificationStatus)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const knownKeysRef = useRef<Set<string>>(new Set())
  const autoDiscoveryRef = useRef(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { setUrlInput(sync.serverUrl) }, [sync.serverUrl])
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current) }, [])

  useEffect(() => {
    const known = knownKeysRef.current
    setSelected(previous => {
      const next = new Set<string>()
      for (const item of pendingItems) {
        if (previous.has(item.key) || !known.has(item.key)) next.add(item.key)
      }
      return next
    })
    knownKeysRef.current = new Set(pendingItems.map(item => item.key))
  }, [pendingItems])

  useEffect(() => {
    if (owner.isOwner || autoDiscoveryRef.current) return
    autoDiscoveryRef.current = true
    if (!sync.discovering) onDiscover()
  }, [owner.isOwner, sync.discovering, onDiscover])

  const handleSaveUrl = () => {
    const result = onSetServerUrl(urlInput)
    if (!result.ok) { showToast(result.error || 'Dirección no reconocida', 'error'); return false }
    showToast('Dirección guardada', 'success')
    return true
  }

  const handleUnpair = async () => {
    if (unpairing) return
    setUnpairing(true)
    const result = await onUnpair()
    setUnpairing(false)
    showToast(result.ok ? 'Dispositivo desvinculado' : result.error || 'No se pudo desvincular', result.ok ? 'success' : 'error')
  }

  const handleTest = async () => {
    if (!urlInput.trim()) { showToast('Escribe la dirección de la dispositivo', 'error'); return }
    const saved = onSetServerUrl(urlInput)
    if (!saved.ok) { showToast(saved.error || 'Dirección no reconocida', 'error'); return }
    setTesting(true)
    const result = await onTestConnection()
    setTesting(false)
    if (result.ok) showToast('✅ Conexión verificada', 'success')
    else if (result.requiresPairing) showToast('Dispositivo encontrada. Ahora escribe el pase.', 'info')
    else showToast(result.error || 'No se pudo conectar', 'error')
  }

  const handleSyncNow = async () => {
    if (!sync.serverUrl || manualSyncing) return
    setManualSyncing(true)
    await onSyncNow()
    setManualSyncing(false)
  }

  const handlePair = async () => {
    if (!/^\d{6}$/.test(pin.trim())) { showToast('El pase tiene 6 dígitos', 'error'); return }
    if (!sync.serverUrl) { showToast('Primero busca y elige tu dispositivo', 'error'); return }
    setPairing(true)
    const result = await onPair(pin.trim())
    setPairing(false)
    if (result.ok) {
      showToast('✅ Pase guardado en este dispositivo', 'success')
      setPin('')
      setEditingPair(false)
    } else {
      showToast(result.error || 'Pase incorrecto', 'error')
    }
  }

  const handleEnableNotifications = async () => {
    const ok = await onRequestNotifications()
    setNotifPerm(ok ? 'granted' : getNotificationStatus())
    showToast(ok ? '🔔 Notificaciones activadas' : 'Permiso denegado', ok ? 'success' : 'error')
  }

  const copyText = async (text: string, key: string) => {
    if (!text) return
    let copiedOk = false
    try {
      await navigator.clipboard.writeText(text)
      copiedOk = true
    } catch {
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        copiedOk = document.execCommand('copy')
        document.body.removeChild(area)
      } catch { copiedOk = false }
    }
    if (!copiedOk) { showToast('No se pudo copiar', 'error'); return }
    setCopied(key)
    if (copyTimer.current) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(''), 2000)
    showToast('Copiado', 'info')
  }

  const toggleSel = (key: string) => {
    setSelected(previous => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const selectAll = () => setSelected(new Set(pendingItems.map(item => item.key)))

  const panelStyle: React.CSSProperties = {
    background: 'var(--bg-surface)', border: '3px solid var(--text-primary)',
    borderRadius: '1rem', padding: '1rem', marginBottom: '0.875rem',
    boxShadow: '4px 4px 0 var(--text-primary)',
  }
  const stepBadge: React.CSSProperties = {
    width: 24, height: 24, borderRadius: 999, display: 'inline-flex',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    background: 'var(--accent)', color: 'var(--ink)', border: '2px solid var(--text-primary)',
    fontFamily: 'JetBrains Mono, monospace', fontSize: 10, fontWeight: 700,
  }
  const fieldStyle: React.CSSProperties = {
    background: 'var(--bg-surface2)', border: '2px solid var(--border-strong)',
    color: 'var(--text-primary)', borderRadius: '0.75rem', outline: 'none',
  }

  const hasServer = !!sync.serverUrl
  const isConnected = hasServer && sync.connected && !sync.authRequired
  const waitingForPhone = isConnected && owner.isOwner && !owner.paired
  const statusColor = isConnected
    ? waitingForPhone ? 'var(--accent-3)' : 'var(--accent-2)'
    : sync.authRequired ? 'var(--accent-3)' : 'var(--bg-surface)'
  const statusText = isConnected || sync.authRequired ? 'var(--ink)' : 'var(--text-primary)'
  const statusTitle = manualSyncing || sync.syncing
      ? 'Sincronizando…'
    : !hasServer
      ? 'Conecta tu dispositivo'
      : sync.authRequired
        ? 'Falta emparejar'
        : sync.connected
          ? waitingForPhone ? 'Servidor local listo' : 'Conectado'
          : 'Sin conexión'
  const lastSyncLabel = sync.lastSync
    ? sync.lastSync.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className="px-4 py-5">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="font-display text-4xl uppercase tracking-tight leading-[0.95] mb-1" style={{ color: 'var(--text-primary)' }}>Sync</h2>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] mb-5" style={{ color: 'var(--text-dim)' }}>Red local · sin internet · sin cuentas</p>

        
        <div style={{
          ...panelStyle,
          background: statusColor,
          color: statusText,
        }}>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border-2"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--text-primary)',
                color: isConnected ? 'var(--event-green)' : sync.authRequired ? 'var(--accent)' : 'var(--text-primary)',
              }}>
              {manualSyncing || sync.syncing
                ? <RefreshCw size={18} className="animate-spin" />
                : isConnected ? <Wifi size={18} />
                  : <WifiOff size={18} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-grotesk text-base font-bold leading-tight">{statusTitle}</p>
              <p className="font-mono text-[10px] leading-relaxed mt-1 opacity-80 break-words">
                {!hasServer
                  ? 'Abre Kalen en la dispositivo y déjala en la misma Wi-Fi. La buscaremos por ti.'
                  : isConnected
                    ? (waitingForPhone
                      ? 'El servidor está activo solo en esta PC. Abre Sync en el celular, conecta ambos a la misma red y escribe el pase.'
                      : sync.mode === 'paused'
                      ? 'Cambios entrantes desactivados. Tus cambios locales sí se envían.'
                      : sync.mode === 'manual'
                        ? pendingCount > 0
                          ? `${pendingCount} cambio${pendingCount !== 1 ? 's' : ''} espera${pendingCount !== 1 ? 'n' : ''} tu decisión en Notificaciones.`
                          : 'Te avisaremos cuando lleguen cambios de otro equipo.'
                        : lastSyncLabel ? `Guardado automático · Última sincronización: ${lastSyncLabel}` : 'Los cambios se guardan automáticamente.')
                    : sync.error || 'Reintentaremos solos. Verifica que Kalen siga abierto y en la misma Wi-Fi.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <button onClick={handleSyncNow} disabled={!hasServer || manualSyncing || sync.syncing}
              className="flex-1 min-w-[8.5rem] inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl border-2 font-grotesk text-sm font-bold disabled:opacity-45 active:scale-[0.98] transition-transform"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
              <RefreshCw size={15} className={manualSyncing || sync.syncing ? 'animate-spin' : ''} />
              {manualSyncing || sync.syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
            </button>
          </div>

          {(sync.outboxCount > 0 || pendingCount > 0) && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {sync.outboxCount > 0 && (
                <span className="rounded-lg px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wide border-2"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--event-orange)' }}>
                  {sync.outboxCount} sin enviar
                </span>
              )}
              {pendingCount > 0 && (
                <button type="button" onClick={onOpenNotifications}
                  className="rounded-lg px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wide border-2"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--accent)' }}>
                  {pendingCount} por revisar · Abrir
                </button>
              )}
            </div>
          )}
        </div>

        {owner.isOwner ? (
          <div style={panelStyle}>
            <div className="flex items-center gap-2 mb-2">
              <KeyRound size={15} style={{ color: 'var(--accent)' }} />
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>Tu pase para el celular</p>
              <button type="button" onClick={() => void handleUnpair()} disabled={!owner.paired || unpairing}
                aria-label={owner.paired ? 'Desvincular dispositivo' : 'Dispositivo sin vincular'}
                title={owner.paired ? 'Tocar para desvincular' : 'Sin vincular'}
                className="ml-auto font-mono text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border enabled:cursor-pointer"
                style={{
                  borderColor: 'var(--text-primary)',
                  background: owner.paired ? 'var(--event-green)' : 'transparent',
                  color: owner.paired ? 'var(--ink)' : 'var(--text-dim)',
                }}>
                {unpairing ? '…' : owner.paired ? 'Vinculado' : 'Sin vincular'}
              </button>
            </div>
            <p className="font-mono text-[10px] leading-relaxed mb-3" style={{ color: 'var(--text-dim)' }}>
              Abre Sync en el celular. Encontrará esta dispositivo automáticamente en la misma Wi-Fi o zona compartida; escribe este pase y listo.
            </p>
            <div className="rounded-xl border-2 px-3 py-3 flex items-center justify-center gap-2 min-w-0"
              style={{ background: 'var(--bg-surface2)', borderColor: 'var(--text-primary)' }}>
              <span className="font-mono font-bold min-w-0 text-center"
                style={{ fontSize: 'clamp(1.45rem, 7vw, 2rem)', letterSpacing: '0.22em', paddingLeft: '0.22em', color: 'var(--accent)' }}>
                {owner.pin || (owner.loaded ? '------' : '······')}
              </span>
              <button onClick={() => void copyText(owner.pin, 'pin')} disabled={!owner.pin}
                aria-label="Copiar pase" title="Copiar pase"
                className="w-9 h-9 shrink-0 rounded-lg border-2 inline-flex items-center justify-center disabled:opacity-30"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)', color: 'var(--text-primary)' }}>
                {copied === 'pin' ? <Check size={15} /> : <Copy size={14} />}
              </button>
            </div>
            <p className="font-mono text-[9px] leading-relaxed mt-2" style={{ color: 'var(--text-faint)' }}>
              El pase cambia después de usarlo. Tu celular seguirá vinculado.
            </p>
            {getDesktopLanUrl() && (
              <p className="font-mono text-[9px] leading-relaxed mt-2 break-all" style={{ color: 'var(--text-dim)' }}>
                Si no aparece en el celular, usa “Conectar manualmente” con: {getDesktopLanUrl()}
              </p>
            )}
          </div>
        ) : (
          <>
            <div style={panelStyle}>
              <div className="flex items-center gap-2 mb-2">
                <span style={stepBadge}>1</span>
                <h3 className="font-grotesk text-base font-bold" style={{ color: 'var(--text-primary)' }}>Encuentra tu dispositivo</h3>
              </div>
              <p className="font-mono text-[10px] leading-relaxed mb-3" style={{ color: 'var(--text-dim)' }}>
                Abre Kalen en la dispositivo y deja ambos equipos en la misma Wi-Fi. La buscaremos por ti.
              </p>

              <div className="rounded-xl border-2 p-3" style={{ background: 'var(--bg-surface2)', borderColor: 'var(--border-strong)' }}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-dim)' }}>{sync.discovering ? 'Buscando…' : 'Dispositivos cerca'}</p>
                  {sync.discovering ? (
                    <button onClick={onCancelDiscovery} className="min-h-[32px] px-2 font-mono text-[10px] font-bold uppercase" style={{ color: 'var(--event-red)' }}>Cancelar</button>
                  ) : (
                    <button onClick={onDiscover} className="min-h-[32px] px-2 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase" style={{ color: 'var(--accent)' }}>
                      <Search size={12} /> Buscar de nuevo
                    </button>
                  )}
                </div>

                <AnimatePresence>
                  {sync.discovering && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex items-center gap-2 py-2 font-grotesk text-sm" style={{ color: 'var(--text-dim)' }}>
                      <Radar size={15} className="animate-pulse shrink-0" />
                      <span className="min-w-0">Buscando tu dispositivo en la Wi-Fi…</span>
                    </motion.div>
                  )}
                  {sync.discovered.map(server => {
                    const active = sync.serverUrl === server.url
                    return (
                      <motion.button
                        key={server.serverId}
                        initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        onClick={() => {
                          onSelectServer(server)
                          showToast(`Dispositivo ${server.hostname} seleccionada`, 'success')
                        }}
                        className="w-full min-w-0 flex items-center gap-3 p-2.5 rounded-xl mb-2 text-left transition-all border-2"
                        style={{
                          background: active ? 'var(--accent)' : 'var(--bg-surface)',
                          borderColor: 'var(--text-primary)',
                          color: active ? 'var(--ink)' : 'var(--text-primary)',
                        }}>
                        <Server size={15} className="shrink-0" />
                        <span className="flex-1 min-w-0">
                          <span className="block font-grotesk text-sm font-bold truncate">{server.hostname}</span>
                          <span className="block font-mono text-[10px] uppercase tracking-wider opacity-80">{active ? 'Dispositivo lista' : server.requiresPairing ? 'Protegida · toca y escribe el pase' : 'Toca para elegirla'}</span>
                        </span>
                        {active && <Check size={15} strokeWidth={3} className="shrink-0" />}
                      </motion.button>
                    )
                  })}
                </AnimatePresence>
                {!sync.discovering && sync.discovered.length === 0 && (
                  <p className="font-mono text-[10px] leading-relaxed" style={{ color: 'var(--text-dim)' }}>
                    {hasServer
                      ? 'Dispositivo guardada. Si no conecta, búscala de nuevo.'
                      : 'No encontramos la dispositivo. Verifica que Kalen esté abierto y en la misma Wi-Fi.'}
                  </p>
                )}
              </div>

              <button type="button" onClick={() => setShowManual(prev => !prev)}
                className="mt-3 min-h-[36px] inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-dim)' }}>
                <Search size={12} /> {showManual ? 'Ocultar conexión manual' : 'Conectar manualmente'}
              </button>
              {showManual && (
                <div className="mt-2 pt-3 border-t-2" style={{ borderColor: 'var(--border)' }}>
                  <label htmlFor="server-url" className="font-mono text-[10px] font-bold uppercase tracking-widest mb-1.5 block" style={{ color: 'var(--text-dim)' }}>Dirección de la dispositivo</label>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 mb-2">
                    <input id="server-url" value={urlInput} onChange={event => setUrlInput(event.target.value)}
                      placeholder="192.168.1.20:3000"
                      inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                      className="min-w-0 w-full"
                      style={{ ...fieldStyle, padding: '11px 12px', fontSize: '0.78rem', fontFamily: 'JetBrains Mono, monospace' }} />
                    <button onClick={handleSaveUrl}
                      className="px-3 min-h-[44px] rounded-xl font-grotesk text-sm font-bold border-2 shrink-0"
                      style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                      Guardar
                    </button>
                  </div>
                  <button onClick={handleTest} disabled={testing || !urlInput.trim()}
                    className="w-full min-h-[44px] py-2.5 rounded-xl font-grotesk text-sm font-bold transition-all disabled:opacity-40 border-2"
                    style={{ borderColor: 'var(--text-primary)', color: 'var(--text-primary)', background: 'transparent' }}>
                    {testing ? 'Probando…' : 'Probar conexión'}
                  </button>
                </div>
              )}
            </div>

            <div style={panelStyle}>
              <div className="flex items-center gap-2 mb-2">
                <span style={stepBadge}>2</span>
                <h3 className="font-grotesk text-base font-bold" style={{ color: 'var(--text-primary)' }}>Escribe tu pase</h3>
              </div>
              {isConnected && hasToken && !editingPair ? (
                <>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--event-green)' }} />
                    <p className="font-grotesk text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>
                      Este dispositivo ya tiene pase. Tus cambios se enviarán solos.
                    </p>
                  </div>
                  <button onClick={() => setEditingPair(true)}
                    className="mt-3 min-h-[36px] font-mono text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--accent)' }}>
                    Usar otro pase
                  </button>
                  <button type="button" onClick={() => void handleUnpair()} disabled={unpairing}
                    aria-label="Desvincular dispositivo" title="Tocar para desvincular"
                    className="mt-2 min-h-[36px] px-3 rounded-xl border-2 font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                    style={{ background: 'var(--event-green)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                    <CheckCircle2 size={13} /> {unpairing ? 'Desvinculando…' : 'Vinculado'}
                  </button>
                </>
              ) : (
                <>
                  <p className="font-mono text-[10px] leading-relaxed mb-3" style={{ color: 'var(--text-dim)' }}>
                    {hasServer
                      ? 'Escribe el pase de 6 dígitos que muestra tu dispositivo. Solo se usa una vez.'
                      : 'Cuando encontremos tu dispositivo, escribe aquí el pase que muestra la pantalla.'}
                  </p>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-stretch">
                    <input
                      value={pin}
                      onChange={event => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
                      onKeyDown={event => { if (event.key === 'Enter') void handlePair() }}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="000000"
                      aria-label="Pase de emparejamiento"
                      disabled={!hasServer || pairing}
                      className="min-w-0 w-full text-center disabled:opacity-45"
                      style={{
                        ...fieldStyle, padding: '11px 8px', fontSize: '1.05rem',
                        fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.28em',
                        paddingLeft: 'calc(8px + 0.28em)',
                      }}
                    />
                    <button onClick={() => void handlePair()} disabled={pairing || pin.length !== 6 || !hasServer}
                      className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-xl font-grotesk text-sm font-bold border-2 disabled:opacity-40 shrink-0"
                      style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                      <Link2 size={14} /> {pairing ? '…' : 'Entrar'}
                    </button>
                  </div>
                  {editingPair && isConnected && (
                    <button onClick={() => setEditingPair(false)}
                      className="mt-3 min-h-[32px] font-mono text-[10px] font-bold uppercase"
                      style={{ color: 'var(--text-dim)' }}>
                      Cancelar
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}

        
        {pendingItems.length > 0 && (
          <div style={panelStyle}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>Cambios por revisar</p>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold" style={{ color: 'var(--accent)' }}>{selected.size}/{pendingItems.length}</span>
                {selected.size < pendingItems.length && (
                  <button onClick={selectAll} className="min-h-[28px] font-mono text-[9px] font-bold uppercase" style={{ color: 'var(--accent)' }}>Todos</button>
                )}
              </div>
            </div>
            <div className="space-y-2 mb-3 max-h-64 overflow-y-auto overscroll-contain">
              {pendingItems.map(item => {
                const on = selected.has(item.key)
                return (
                  <button key={item.key} onClick={() => toggleSel(item.key)} aria-pressed={on}
                    className="w-full min-w-0 flex items-center gap-2.5 p-2.5 rounded-xl border-2 text-left"
                    style={{ background: on ? 'var(--bg-surface2)' : 'transparent', borderColor: 'var(--text-primary)' }}>
                    <span className="w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0"
                      style={{ background: on ? 'var(--accent)' : 'transparent', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
                      {on && <Check size={13} strokeWidth={3.5} />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0"
                          style={{ color: 'var(--text-dim)', borderColor: 'var(--border-strong)' }}>
                          {DOMAIN_LABEL[item.domain]}
                        </span>
                        <span className="block font-grotesk text-sm font-bold truncate"
                          style={{ color: item.kind === 'delete' ? 'var(--event-red)' : 'var(--text-primary)' }}>
                          {item.label}
                        </span>
                      </span>
                      {item.detail && (
                        <span className="block font-mono text-[9px] mt-0.5 truncate" style={{ color: 'var(--text-dim)' }}>{item.detail}</span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => { onApplyPending(Array.from(selected)); }}
              disabled={selected.size === 0}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-2 rounded-xl font-display uppercase tracking-wider text-xs border-[3px] disabled:opacity-40"
              style={{ background: 'var(--accent)', color: 'var(--ink)', borderColor: 'var(--text-primary)' }}>
              <ArrowRight size={15} strokeWidth={3} /> Aplicar {selected.size} seleccionado{selected.size !== 1 ? 's' : ''}
            </motion.button>
            <button type="button" onClick={onOpenNotifications}
              className="w-full min-h-[40px] mt-2 font-mono text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--accent)' }}>
              Abrir centro de notificaciones
            </button>
          </div>
        )}

        
        <div style={panelStyle}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-grotesk text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Notificaciones del sistema</p>
              <p className="font-mono text-[10px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-dim)' }}>
                {notifPerm === 'granted' ? 'Activadas — avisos de cambios mientras Kalen esté abierta'
                  : notifPerm === 'denied' ? 'Bloqueadas en este dispositivo'
                  : notifPerm === 'unsupported' ? 'No disponibles en este dispositivo'
                  : 'Avisarte de cambios mientras la app está abierta'}
              </p>
            </div>
            {notifPerm === 'granted'
              ? <Bell size={18} className="shrink-0" style={{ color: 'var(--event-green)' }} />
              : notifPerm === 'default'
                ? <button onClick={() => void handleEnableNotifications()} className="shrink-0 px-3 min-h-[40px] rounded-xl font-grotesk text-xs font-bold border-2" style={{ background: 'var(--accent)', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>Activar</button>
                : <BellOff size={18} className="shrink-0" style={{ color: 'var(--text-dim)' }} />}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
