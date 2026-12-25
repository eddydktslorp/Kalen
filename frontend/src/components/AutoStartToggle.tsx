import { useEffect, useState } from 'react'
import { Power } from 'lucide-react'

interface KalenDesktop {
  isDesktop?: boolean
  getAutoStart?: () => Promise<boolean>
  setAutoStart?: (enable: boolean) => Promise<boolean>
}

interface KalenNative {
  getAutoStart?: () => boolean
  setAutoStart?: (enable: boolean) => boolean
  requestNotificationPermission?: () => void
}

export function AutoStartToggle() {
  const desktop = (window as unknown as { kalenDesktop?: KalenDesktop }).kalenDesktop
  const native = (window as unknown as { kalenNative?: KalenNative }).kalenNative
  const mode = desktop?.getAutoStart ? 'desktop' : native?.getAutoStart ? 'native' : null
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (mode === 'desktop') {
      desktop?.getAutoStart?.().then(setEnabled).catch(() => {})
    } else if (mode === 'native') {
      try { setEnabled(!!native?.getAutoStart?.()) } catch { setEnabled(false) }
    }
  }, [mode, desktop, native])

  if (!mode) return null

  const toggle = async () => {
    if (busy) return
    const next = !enabled
    setBusy(true)
    try {
      let applied = next
      if (mode === 'desktop') {
        applied = await desktop?.setAutoStart?.(next) ?? next
      } else {
        if (next) native?.requestNotificationPermission?.()
        applied = !!native?.setAutoStart?.(next)
      }
      setEnabled(applied)
    } catch {
      setEnabled(!next)
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'desktop'
    ? 'Iniciar al encender la PC'
    : 'Iniciar al encender el celular'
  const activeText = mode === 'desktop'
    ? 'Se abre al iniciar y sigue activo en segundo plano'
    : 'Se abre al iniciar y sigue activo en segundo plano'

  return (
    <button type="button" onClick={() => void toggle()} aria-pressed={enabled} disabled={busy}
      className="w-full flex items-center justify-between gap-3 p-4 rounded-2xl mb-2 text-left border-[3px] shadow-[4px_4px_0_var(--text-primary)] disabled:opacity-60"
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--text-primary)' }}>
      <div className="flex items-center gap-3 min-w-0">
        <Power size={18} className="shrink-0" style={{ color: enabled ? 'var(--accent)' : 'var(--text-dim)' }} />
        <div className="min-w-0">
          <p className="font-grotesk text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{title}</p>
          <p className="font-mono text-[10px] uppercase tracking-wider leading-relaxed" style={{ color: 'var(--text-dim)' }}>
            {enabled ? activeText : 'Desactivado'}
          </p>
        </div>
      </div>
      <span className="w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center"
        style={{ background: enabled ? 'var(--accent)' : 'transparent', borderColor: 'var(--text-primary)', color: 'var(--ink)' }}>
        {enabled && <span style={{ fontWeight: 900 }}>✓</span>}
      </span>
    </button>
  )
}
