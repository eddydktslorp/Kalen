// Detecta dónde corre la app para adaptar la UI de sincronización.
// - Escritorio (Electron): es el servidor (arranca el backend).
// - Móvil (Capacitor/Android): es cliente.
// - Web normal: cliente.

export type AppRole = 'server' | 'client'

export type UpdateResult = {
  state: 'current' | 'available' | 'downloaded' | 'installing' | 'error' | 'unavailable'
  version?: string
  currentVersion?: string
  message?: string
}

interface KalenDesktop {
  isDesktop?: boolean
  platform?: string
  getServerInfo?: () => Promise<{ port: number; url: string; role: AppRole; lanUrl?: string }>
  notify?: (title: string, body: string) => Promise<boolean>
  checkForUpdates?: () => Promise<UpdateResult>
  downloadUpdate?: () => Promise<UpdateResult>
  installUpdate?: () => Promise<UpdateResult>
}

interface KalenNative {
  getLocalIpv4?: () => string
  getAutoStart?: () => boolean
  setAutoStart?: (enable: boolean) => boolean
  requestNotificationPermission?: () => void
  areNotificationsEnabled?: () => boolean
  requestLocalNetworkPermission?: () => void
  notify?: (title: string, body: string) => void
  openYape?: () => boolean
  saveYapeQr?: () => boolean
}

export function getDesktop(): KalenDesktop | undefined {
  return (window as unknown as { kalenDesktop?: KalenDesktop }).kalenDesktop
}

export function getKalenNative(): KalenNative | undefined {
  return (window as unknown as { kalenNative?: KalenNative }).kalenNative
}

export function isDesktopApp(): boolean {
  return !!getDesktop()?.isDesktop
}

export function isCapacitor(): boolean {
  const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }
  try { return !!w.Capacitor?.isNativePlatform?.() } catch { return false }
}

// La app Android expone la IPv4 de la Wi-Fi mediante una pequeña interfaz
// nativa. Sin ella, el navegador no permite conocer la subred local para
// descubrir el servidor.
export function getLocalIpv4(): string | null {
  try {
    const ip = getKalenNative()?.getLocalIpv4?.()?.trim()
    if (ip && /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) && ip !== '0.0.0.0') return ip
  } catch { /* interfaz no disponible */ }
  return null
}

// En escritorio somos servidor; en móvil/web somos cliente.
export function getAppRole(): AppRole {
  return isDesktopApp() ? 'server' : 'client'
}

// URL local del backend cuando la app es servidor (para mostrar al usuario).
let desktopLanUrl = ''

export async function getServerUrlIfDesktop(): Promise<string | null> {
  const d = getDesktop()
  if (!d?.getServerInfo) return null
  try { const info = await d.getServerInfo(); desktopLanUrl = info.lanUrl || ''; return info.url } catch { return null }
}

export function getDesktopLanUrl(): string { return desktopLanUrl }

export function getNotificationStatus(): NotificationPermission | 'unsupported' {
  const native = getKalenNative()
  if (native?.notify) {
    try { return native.areNotificationsEnabled?.() ? 'granted' : 'default' } catch { return 'default' }
  }
  if (getDesktop()?.notify) return 'granted'
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

export async function requestSystemNotifications(): Promise<boolean> {
  const native = getKalenNative()
  if (native?.requestNotificationPermission) {
    try {
      if (native.areNotificationsEnabled?.()) return true
      native.requestNotificationPermission()
      return true
    } catch { return false }
  }
  if (getDesktop()?.notify) return true
  if (typeof Notification === 'undefined') return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  try { return (await Notification.requestPermission()) === 'granted' } catch { return false }
}

export function sendSystemNotification(title: string, body: string) {
  const native = getKalenNative()
  if (native?.notify) {
    try {
      if (native.areNotificationsEnabled?.() !== false) native.notify(title, body)
      return
    } catch { return }
  }
  const desktop = getDesktop()
  if (desktop?.notify) {
    void desktop.notify(title, body).catch(() => {})
    return
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try { new Notification(title, { body, icon: '/icon.svg' }) } catch { /* ignorar */ }
  }
}

export function openYapeSupport(): boolean {
  const native = getKalenNative()
  if (native?.openYape) {
    try { return native.openYape() } catch { return false }
  }
  try {
    window.open('https://www.yape.com.pe/', '_blank', 'noopener,noreferrer')
    return true
  } catch { return false }
}

export function downloadYapeQr(): boolean {
  const native = getKalenNative()
  if (native?.saveYapeQr) {
    try { return native.saveYapeQr() } catch { return false }
  }
  try {
    const link = document.createElement('a')
    link.href = '/support/yape-qr.png'
    link.download = 'kalen-qr-yape.png'
    document.body.appendChild(link)
    link.click()
    link.remove()
    return true
  } catch { return false }
}
