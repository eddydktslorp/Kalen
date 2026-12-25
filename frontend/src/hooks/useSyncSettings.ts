import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  DiscoveredServer, DomainSyncStatus, SyncDomain, SyncMode, SyncState,
} from '@/types'
import {
  persistMode, persistServerId, persistServerUrl, persistToken, readStoredMode,
  readStoredServerId, readStoredServerUrl, readStoredToken, syncFetch,
} from '@/lib/syncClient'
import { normalizeServerUrl } from '@/lib/syncCore'
import { getAppRole, getKalenNative, getLocalIpv4, getServerUrlIfDesktop, isCapacitor, requestSystemNotifications } from '@/lib/platform'
import type { CollectionConnection } from '@/hooks/useSyncedCollection'

type Probe = { online: boolean | null; error: string | null; authRequired: boolean }
type OwnerInfo = { isOwner: boolean; pin: string; paired: boolean; loaded: boolean }
type SyncConfig = { serverUrl: string; mode: SyncMode; token: string }
type StatusMap = Record<SyncDomain, DomainSyncStatus>
export type TestConnectionResult = { ok: boolean; error?: string; requiresPairing?: boolean }

function emptyStatus(): DomainSyncStatus {
  return {
    syncing: false, online: null, lastSync: null, error: null,
    authRequired: false, pendingCount: 0, outboxCount: 0,
  }
}

function emptyStatuses(): StatusMap {
  return { events: emptyStatus(), periods: emptyStatus(), schedule: emptyStatus() }
}

function isSameOrigin(url: string, origin: string): boolean {
  try { return new URL(url).origin === origin } catch { return false }
}

function hostsInSubnet(ip: string): string[] {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return []
  const prefix = `${parts[0]}.${parts[1]}.${parts[2]}`
  return Array.from({ length: 254 }, (_, i) => `${prefix}.${i + 1}`)
}

async function discoverServers(
  savedUrl: string,
  onFound: (server: DiscoveredServer) => void,
  isCancelled: () => boolean,
) {
  const hosts: string[] = ['localhost', '127.0.0.1']
  const ports: string[] = ['3100', '3000', '3101']
  let savedIpv4 = ''

  if (savedUrl) {
    try {
      const url = new URL(savedUrl)
      const port = url.port || (url.protocol === 'https:' ? '443' : '80')
      if (!ports.includes(port)) ports.unshift(port)
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname)) {
        savedIpv4 = url.hostname
      }
    } catch {  }
  }

  const localIp = getLocalIpv4()
  const subnetIp = localIp || savedIpv4
  if (subnetIp) {
    for (const host of hostsInSubnet(subnetIp)) {
      if (host !== subnetIp) hosts.push(host)
    }
  }

  const uniqueHosts = Array.from(new Set(hosts))
  const uniqPorts = Array.from(new Set(ports))
  const targets: { host: string; port: string }[] = []
  if (savedUrl) {
    try {
      const saved = new URL(savedUrl)
      targets.push({ host: saved.hostname, port: saved.port || (saved.protocol === 'https:' ? '443' : '80') })
    } catch {  }
  }
  for (const port of uniqPorts) {
    for (const host of uniqueHosts) {
      if (!targets.some(t => t.host === host && t.port === port)) targets.push({ host, port })
    }
  }

  const seen = new Set<string>()
  let foundAny = false
  const probePing = async (url: string): Promise<Response> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 800)
    try {
      return await fetch(`${url}/api/ping`, { signal: controller.signal, cache: 'no-store' })
    } finally {
      clearTimeout(timer)
    }
  }
  const probe = async ({ host, port }: { host: string; port: string }) => {
    if (isCancelled()) return
    const url = `http://${host}:${port}`
    try {
      const res = await probePing(url)
      if (!res.ok) return
      const data = await res.json()
      if (data?.server === 'Kalen' && data?.serverId && !seen.has(data.serverId)) {
        seen.add(data.serverId)
        foundAny = true
        onFound({
          url,
          serverId: data.serverId,
          hostname: data.hostname || host,
          version: data.version || '?',
          requiresPairing: !!data.requiresPairing,
        })
      }
    } catch {  }
  }

  const batchSize = 128
  for (let i = 0; i < targets.length; i += batchSize) {
    if (isCancelled()) break
    await Promise.all(targets.slice(i, i + batchSize).map(probe))
    if (foundAny) break
  }
}

export function useSyncSettings() {
  const role = getAppRole()
  const native = isCapacitor()
  const [config, setConfigState] = useState<SyncConfig>(() => ({
    serverUrl: readStoredServerUrl(),
    mode: readStoredMode(),
    token: readStoredToken(),
  }))
  const configRef = useRef(config)
  configRef.current = config

  const [statuses, setStatuses] = useState<StatusMap>(emptyStatuses)
  const [probe, setProbeState] = useState<Probe>({ online: null, error: null, authRequired: false })
  const probeRef = useRef(probe)
  probeRef.current = probe
  const [serverId, setServerId] = useState<string | null>(() => readStoredServerId() || null)
  const knownServerIdRef = useRef(serverId)
  knownServerIdRef.current = serverId
  const [discovered, setDiscovered] = useState<DiscoveredServer[]>([])
  const [discovering, setDiscovering] = useState(false)
  const [changeRevision, setChangeRevision] = useState(0)
  const [ownerInfo, setOwnerInfo] = useState<OwnerInfo>({
    isOwner: role === 'server', pin: '', paired: false, loaded: false,
  })
  const discoveryCancelRef = useRef(false)
  const discoveryRunRef = useRef(0)

  const setProbe = useCallback((next: Probe) => {
    probeRef.current = next
    setProbeState(next)
  }, [])

  const rememberServerId = useCallback((id: string) => {
    if (!id) return
    knownServerIdRef.current = id
    setServerId(id)
    persistServerId(id)
  }, [])

  const applyConfig = useCallback((next: SyncConfig, options?: { keepIdentity?: boolean }) => {
    const previous = configRef.current
    if (
      previous.serverUrl === next.serverUrl &&
      previous.mode === next.mode &&
      previous.token === next.token
    ) return

    configRef.current = next
    setConfigState(next)
    persistServerUrl(next.serverUrl)
    persistMode(next.mode)
    persistToken(next.token)

    if (previous.serverUrl !== next.serverUrl) {
      setStatuses(emptyStatuses())
      setProbe({ online: null, error: null, authRequired: false })
      if (!options?.keepIdentity) {
        knownServerIdRef.current = null
        setServerId(null)
        persistServerId('')
      }
      setOwnerInfo({ isOwner: role === 'server', pin: '', paired: false, loaded: false })
    } else if (previous.token !== next.token) {
      setProbe({ online: null, error: null, authRequired: false })
    }
  }, [role, setProbe])

  const setServerUrl = useCallback((raw: string): { ok: boolean; error?: string } => {
    const normalized = normalizeServerUrl(raw)
    if (!normalized) return { ok: false, error: 'No pudimos reconocer esa dirección. Ejemplo: 192.168.1.20:3000' }
    const current = configRef.current
    const sameServer = current.serverUrl === normalized
    applyConfig({
      ...current,
      serverUrl: normalized,
      token: sameServer ? current.token : '',
    })
    return { ok: true }
  }, [applyConfig])

  const setSyncMode = useCallback((mode: SyncMode) => {
    applyConfig({ ...configRef.current, mode })
  }, [applyConfig])

  const forgetServer = useCallback(() => {
    const current = configRef.current
    if (current.serverUrl || current.token) applyConfig({ ...current, serverUrl: '', token: '' })
    discoveryCancelRef.current = true
    discoveryRunRef.current += 1
    setDiscovering(false)
    setDiscovered([])
  }, [applyConfig])

  const unpair = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const current = configRef.current
    if (!current.serverUrl) return { ok: true }
    if (role === 'server' || ownerInfo.isOwner) {
      try {
        const res = await fetch(`${current.serverUrl}/api/pair/reset`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ unpair: true }),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        setOwnerInfo({ isOwner: true, pin: data.pin || '', paired: false, loaded: true })
        applyConfig({ ...current, token: data.ownerToken || current.token })
        return { ok: true }
      } catch {
        return { ok: false, error: 'No se pudo desvincular el dispositivo' }
      }
    }
    try {
      await fetch(`${current.serverUrl}/api/pair/unpair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Kalen-Token': current.token },
        body: '{}',
      })
    } catch { }
    forgetServer()
    return { ok: true }
  }, [role, ownerInfo.isOwner, applyConfig, forgetServer])

  const selectServer = useCallback((server: DiscoveredServer) => {
    const current = configRef.current
    const sameServer = current.serverUrl === server.url
    applyConfig({
      ...current,
      serverUrl: server.url,
      token: sameServer ? current.token : '',
    }, { keepIdentity: true })
    rememberServerId(server.serverId)
  }, [applyConfig, rememberServerId])

  const reportStatus = useCallback((domain: SyncDomain, patch: Partial<DomainSyncStatus>) => {
    setStatuses(previous => {
      const current = previous[domain]
      let changed = false
      const next = { ...current }
      for (const key of Object.keys(patch) as (keyof DomainSyncStatus)[]) {
        const value = patch[key]
        if (value !== undefined && current[key] !== value) {
          ;(next as unknown as Record<string, unknown>)[key] = value
          changed = true
        }
      }
      return changed ? { ...previous, [domain]: next } : previous
    })
  }, [])

  const connection: CollectionConnection = useMemo(() => ({
    serverUrl: config.serverUrl,
    mode: config.mode,
    token: config.token,
    changeRevision,
    reportStatus,
  }), [config.serverUrl, config.mode, config.token, changeRevision, reportStatus])

  useEffect(() => {
    if (!config.serverUrl || typeof EventSource === 'undefined') return
    const url = new URL('/api/stream', config.serverUrl)
    if (config.token) url.searchParams.set('token', config.token)
    const stream = new EventSource(url.toString())
    stream.onmessage = event => {
      if (event.data === 'unpair') {
        if (role !== 'server') {
          forgetServer()
        } else {
          const serverUrl = configRef.current.serverUrl
          void fetch(`${serverUrl}/api/pair/status`, { cache: 'no-store' }).then(res => res.json()).then(data => {
            if (!data?.owner) return
            setOwnerInfo({ isOwner: true, pin: data.pin || '', paired: !!data.paired, loaded: true })
            if (data.ownerToken) applyConfig({ ...configRef.current, token: data.ownerToken })
          }).catch(() => {})
        }
        return
      }
      setChangeRevision(value => value + 1)
    }
    return () => stream.close()
  }, [config.serverUrl, config.token, role, applyConfig, forgetServer])

  useEffect(() => {
    if (role !== 'server' || native) return
    let cancelled = false
    void getServerUrlIfDesktop().then(raw => {
      if (cancelled || !raw) return
      const normalized = normalizeServerUrl(raw)
      if (!normalized || configRef.current.serverUrl === normalized) return
      applyConfig({ ...configRef.current, serverUrl: normalized, token: '' })
    })
    return () => { cancelled = true }
  }, [role, native, applyConfig])

  useEffect(() => {
    if (role === 'server' || native || configRef.current.serverUrl) return
    if (!/^https?:$/.test(window.location.protocol)) return
    let cancelled = false
    let retry: ReturnType<typeof setTimeout> | undefined
    const probe = async () => {
      try {
        const res = await syncFetch(window.location.origin, '/api/ping', {}, 2000, '')
        if (!res.ok) throw new Error('not kalen')
        const data = await res.json().catch(() => ({}))
        if (cancelled || configRef.current.serverUrl) return
        if (data?.server === 'Kalen') {
          applyConfig({ ...configRef.current, serverUrl: window.location.origin, token: '' })
          if (data.serverId) rememberServerId(data.serverId)
          return
        }
      } catch {  }
      if (!cancelled && !configRef.current.serverUrl) retry = setTimeout(probe, 1000)
    }
    void probe()
    return () => {
      cancelled = true
      if (retry) clearTimeout(retry)
    }
  }, [role, native, applyConfig, rememberServerId])

  useEffect(() => {
    const url = config.serverUrl
    if (!url) return
    const sameOrigin = !native && isSameOrigin(url, window.location.origin)
    if (role !== 'server' && !sameOrigin) return
    let cancelled = false

    const refreshOwner = async () => {
      try {
        const res = await fetch(`${url}/api/pair/status`, { cache: 'no-store' })
        if (!res.ok || cancelled) return
        const data = await res.json()
        if (cancelled) return
        if (data.owner) {
          const next = { isOwner: true, pin: data.pin || '', paired: !!data.paired, loaded: true }
          setOwnerInfo(previous => (
            previous.isOwner === next.isOwner && previous.pin === next.pin &&
            previous.paired === next.paired && previous.loaded === next.loaded
              ? previous
              : next
          ))
          if (data.serverId) rememberServerId(data.serverId)
          if (data.ownerToken && data.ownerToken !== configRef.current.token) {
            applyConfig({ ...configRef.current, token: data.ownerToken })
          }
        } else {
          setOwnerInfo(previous => {
            const next = {
              ...previous,
              isOwner: role === 'server' ? previous.isOwner : false,
              pin: role === 'server' ? previous.pin : '',
              loaded: true,
            }
            return (
              previous.isOwner === next.isOwner && previous.pin === next.pin &&
              previous.paired === next.paired && previous.loaded === next.loaded
                ? previous
                : next
            )
          })
        }
      } catch {  }
    }

    void refreshOwner()
    const interval = setInterval(() => { void refreshOwner() }, 5000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [role, native, config.serverUrl, applyConfig, rememberServerId])

  const testConnection = useCallback(async (): Promise<TestConnectionResult> => {
    const { serverUrl, token } = configRef.current
    if (!serverUrl) return { ok: false, error: 'Configura primero la URL del servidor' }
    try {
      const res = await syncFetch(serverUrl, '/api/state', {}, 4500, token)
      if (res.status === 401) {
        const failure = { online: false, error: 'Emparejamiento requerido', authRequired: true }
        setProbe(failure)
        return { ok: false, requiresPairing: true, error: 'Escribe el pase que muestra el dispositivo' }
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json().catch(() => ({}))
      if (data?.serverId) rememberServerId(data.serverId)
      setProbe({ online: true, error: null, authRequired: false })
      return { ok: true }
    } catch {
      setProbe({ online: false, error: 'No se pudo conectar', authRequired: false })
      return { ok: false, error: 'No se pudo conectar con el servidor' }
    }
  }, [rememberServerId, setProbe])

  const pairWithServer = useCallback(async (pin: string): Promise<{ ok: boolean; error?: string }> => {
    const { serverUrl } = configRef.current
    if (!serverUrl) return { ok: false, error: 'Configura primero la URL del servidor' }
    try {
      const res = await syncFetch(serverUrl, '/api/pair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      }, 5000, '')
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.token) {
        return { ok: false, error: data?.error || 'Pase incorrecto' }
      }
      applyConfig({ ...configRef.current, token: data.token })
      if (data.serverId) rememberServerId(data.serverId)
      setProbe({ online: true, error: null, authRequired: false })
      return { ok: true }
    } catch {
      return { ok: false, error: 'No se pudo conectar' }
    }
  }, [applyConfig, rememberServerId, setProbe])

  const discover = useCallback(async () => {
    try { getKalenNative()?.requestLocalNetworkPermission?.() } catch { }
    discoveryCancelRef.current = false
    const runId = ++discoveryRunRef.current
    setDiscovering(true)
    setDiscovered([])
    let switched = false
    await discoverServers(
      configRef.current.serverUrl,
      server => {
        if (discoveryRunRef.current !== runId) return
        setDiscovered(previous => previous.some(item => item.serverId === server.serverId)
          ? previous
          : [...previous, server])
        const current = configRef.current
        const knownId = knownServerIdRef.current
        if (knownId && server.serverId === knownId && current.serverUrl !== server.url && !switched) {
          switched = true
          applyConfig({ ...current, serverUrl: server.url }, { keepIdentity: true })
        } else if (!current.serverUrl && !server.requiresPairing) {
          applyConfig({ ...current, serverUrl: server.url })
        }
      },
      () => discoveryCancelRef.current || discoveryRunRef.current !== runId,
    )
    if (discoveryRunRef.current === runId) setDiscovering(false)
  }, [applyConfig])

  const cancelDiscovery = useCallback(() => {
    discoveryCancelRef.current = true
    discoveryRunRef.current += 1
    setDiscovering(false)
  }, [])

  const requestNotificationPermission = useCallback(async () => {
    return requestSystemNotifications()
  }, [])

  const statusList = Object.values(statuses)
  const domainSignals = statusList
    .map(status => status.online)
    .filter((value): value is boolean => value !== null)
  const hasDomainSignal = domainSignals.length > 0
  const authRequired = statusList.some(status => status.authRequired) || (!hasDomainSignal && probe.authRequired)
  const connected = !!config.serverUrl && !authRequired && (
    hasDomainSignal ? domainSignals.some(Boolean) : probe.online === true
  )
  const lastSyncValues = statusList.map(status => status.lastSync).filter((value): value is number => typeof value === 'number')
  const lastSync = lastSyncValues.length > 0 ? new Date(Math.max(...lastSyncValues)) : null
  const domainError = statusList.find(status => status.error)?.error ?? null
  const error = authRequired ? 'Emparejamiento requerido' : (domainError ?? (connected ? null : probe.error))
  const pendingCount = statusList.reduce((total, status) => total + status.pendingCount, 0)
  const outboxCount = statusList.reduce((total, status) => total + status.outboxCount, 0)

  const sync: SyncState = {
    connected,
    syncing: statusList.some(status => status.syncing),
    lastSync,
    serverUrl: config.serverUrl,
    mode: config.mode,
    serverId,
    discovered,
    discovering,
    authRequired,
    error: config.serverUrl ? error : null,
    pendingCount,
    outboxCount,
  }
  useEffect(() => {
    if (!config.serverUrl || !config.token || !connected) return
    let cancelled = false
    void (async () => {
      try {
        const res = await syncFetch(config.serverUrl, '/api/state', {}, 3000, config.token)
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled && data?.serverId) rememberServerId(data.serverId)
      } catch {  }
    })()
    return () => { cancelled = true }
  }, [config.serverUrl, config.token, connected, rememberServerId])

  useEffect(() => {
    if (!native || connected || authRequired) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let attempt = 0
    const delays = [300, 1000, 2500, 5000, 10000, 20000]
    const schedule = () => {
      timer = setTimeout(() => {
        if (cancelled) return
        void discover().finally(() => {
          if (cancelled) return
          attempt += 1
          schedule()
        })
      }, delays[Math.min(attempt, delays.length - 1)])
    }
    const retryOnResume = () => {
      if (cancelled || document.visibilityState !== 'visible') return
      void discover()
    }
    schedule()
    document.addEventListener('visibilitychange', retryOnResume)
    window.addEventListener('online', retryOnResume)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', retryOnResume)
      window.removeEventListener('online', retryOnResume)
    }
  }, [native, connected, authRequired, discover])

  return {
    connection,
    sync,
    setServerUrl,
    selectServer,
    setSyncMode,
    unpair,
    testConnection,
    pairWithServer,
    discover,
    cancelDiscovery,
    requestNotificationPermission,
    owner: {
      isOwner: role === 'server' || ownerInfo.isOwner,
      pin: ownerInfo.pin,
      paired: ownerInfo.paired,
      loaded: ownerInfo.loaded,
    },
    hasToken: !!config.token,
  }
}
