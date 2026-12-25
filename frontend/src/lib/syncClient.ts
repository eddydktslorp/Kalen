import type { SyncMode } from '@/types'
import { normalizeServerUrl } from '@/lib/syncCore'

export const SYNC_STORAGE = {
  serverUrl: 'kalen_server_url',
  mode: 'kalen_sync_mode',
  legacyAutoSync: 'kalen_auto_sync',
  clientId: 'kalen_client_id',
  token: 'kalen_pair_token',
  serverId: 'kalen_server_id',
} as const

function safeGet(key: string): string {
  try { return localStorage.getItem(key) ?? '' } catch { return '' }
}

function safeSet(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch {  }
}

function safeRemove(key: string) {
  try { localStorage.removeItem(key) } catch {  }
}

export function getClientId(): string {
  let id = safeGet(SYNC_STORAGE.clientId)
  if (!id) {
    id = `client-${Math.random().toString(36).slice(2, 10)}`
    safeSet(SYNC_STORAGE.clientId, id)
  }
  return id
}

export function readStoredMode(): SyncMode {
  const saved = safeGet(SYNC_STORAGE.mode)
  if (saved === 'auto' || saved === 'manual' || saved === 'paused') return saved
  const legacy = safeGet(SYNC_STORAGE.legacyAutoSync)
  return legacy === 'false' ? 'manual' : 'auto'
}

export function readStoredServerUrl(): string {
  return normalizeServerUrl(safeGet(SYNC_STORAGE.serverUrl)) ?? ''
}

export function readStoredToken(): string {
  return safeGet(SYNC_STORAGE.token)
}

export function readStoredServerId(): string {
  return safeGet(SYNC_STORAGE.serverId)
}

export function persistServerUrl(url: string) { safeSet(SYNC_STORAGE.serverUrl, url) }

export function persistMode(mode: SyncMode) {
  safeSet(SYNC_STORAGE.mode, mode)
  safeSet(SYNC_STORAGE.legacyAutoSync, String(mode === 'auto'))
}

export function persistToken(token: string) {
  if (token) safeSet(SYNC_STORAGE.token, token)
  else safeRemove(SYNC_STORAGE.token)
}

export function persistServerId(serverId: string) {
  if (serverId) safeSet(SYNC_STORAGE.serverId, serverId)
  else safeRemove(SYNC_STORAGE.serverId)
}

export async function syncFetch(
  serverUrl: string,
  path: string,
  init: RequestInit = {},
  timeoutMs = 6000,
  token = '',
): Promise<Response> {
  const headers = new Headers(init.headers)
  if (token && !headers.has('X-Kalen-Token')) headers.set('X-Kalen-Token', token)
  if (!headers.has('X-Kalen-Client')) headers.set('X-Kalen-Client', getClientId())
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(`${serverUrl}${path}`, { ...init, headers, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}
