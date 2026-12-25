import { useCallback, useEffect, useRef, useState } from 'react'
import type { DomainSyncStatus, SyncDomain, SyncMode } from '@/types'
import { syncFetch } from '@/lib/syncClient'
import {
  applyRemoteSelection,
  clearSentOutbox,
  diffRemote,
  emptyOutbox,
  hasOutboxChanges,
  mergeCollections,
  normalizePending,
  outboxSize,
  overlayOutbox,
  parseOutbox,
  parseTombstones,
  queueDelete,
  queueUpsert,
  type Outbox,
  type PendingChanges,
  type RemoteSnapshot,
  type SyncEntity,
} from '@/lib/syncCore'

const POLL_MS = 15000
const REQUEST_TIMEOUT_MS = 6000

export interface CollectionConnection {
  serverUrl: string
  mode: SyncMode
  token: string
  changeRevision?: number
  reportStatus: (domain: SyncDomain, patch: Partial<DomainSyncStatus>) => void
}

export interface AppliedSummary {
  domain: SyncDomain
  added: number
  updated: number
  deleted: number
  applied: number
  pending: boolean
}

interface SyncedCollectionOptions<T extends SyncEntity> {
  domain: SyncDomain
  storageKey: string
  outboxKey: string
  endpoint: string
  field: 'events' | 'periods' | 'blocks'
  normalize: (value: unknown) => T | null
  connection: CollectionConnection
  onApplied?: (summary: AppliedSummary) => void
}

function readStorage(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}

function writeStorage(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* ignorar */ }
}

function loadLocal<T extends SyncEntity>(key: string, normalize: (value: unknown) => T | null): T[] {
  try {
    const raw = JSON.parse(readStorage(key) || '[]')
    if (!Array.isArray(raw)) return []
    const map = new Map<string, T>()
    for (const value of raw) {
      const item = normalize(value)
      if (item) map.set(item.id, item)
    }
    return Array.from(map.values())
  } catch {
    return []
  }
}

function parseRemote<T extends SyncEntity>(
  data: unknown,
  field: string,
  normalize: (value: unknown) => T | null,
): RemoteSnapshot<T> {
  const body = data && typeof data === 'object' ? data as Record<string, unknown> : {}
  const raw = Array.isArray(body[field]) ? body[field] as unknown[] : []
  const map = new Map<string, T>()
  for (const value of raw) {
    const item = normalize(value)
    if (item) map.set(item.id, item)
  }
  return { items: Array.from(map.values()), deleted: parseTombstones(body.deleted) }
}

function loadDismissed(key: string): Record<string, number> {
  try { return parseTombstones(JSON.parse(readStorage(key) || '{}')) } catch { return {} }
}

function filterPending<T extends SyncEntity>(diff: PendingChanges<T>, dismissed: Record<string, number>): PendingChanges<T> {
  const upserts = diff.upserts.filter(item => dismissed[item.id] !== (item.updated ?? 0))
  const deleted: Record<string, number> = {}
  for (const [id, timestamp] of Object.entries(diff.deleted)) {
    if (dismissed[id] !== timestamp) deleted[id] = timestamp
  }
  return normalizePending({
    items: upserts,
    upserts,
    deleted,
    addedCount: diff.addedCount,
    updatedCount: diff.updatedCount,
    deletedCount: Object.keys(deleted).length,
  })
}

function pendingSignature<T extends SyncEntity>(pending: PendingChanges<T> | null): string {
  if (!pending) return ''
  const upserts = pending.upserts.map(item => `${item.id}@${item.updated ?? 0}`).sort().join(',')
  const deleted = Object.entries(pending.deleted).map(([id, ts]) => `${id}@${ts}`).sort().join(',')
  return `${upserts}|${deleted}`
}

export function useSyncedCollection<T extends SyncEntity>({
  domain, storageKey, outboxKey, endpoint, field, normalize, connection, onApplied,
}: SyncedCollectionOptions<T>) {
  const [items, setItems] = useState<T[]>(() => loadLocal(storageKey, normalize))
  const itemsRef = useRef(items)
  const [pending, setPendingState] = useState<PendingChanges<T> | null>(null)
  const pendingRef = useRef<PendingChanges<T> | null>(null)
  const remoteRef = useRef<RemoteSnapshot<T> | null>(null)
  const outboxRef = useRef<Outbox<T> | null>(null)
  if (outboxRef.current === null) outboxRef.current = parseOutbox<T>(readStorage(outboxKey))
  const dismissedKey = `${outboxKey}:dismissed`
  const dismissedRef = useRef<Record<string, number> | null>(null)
  if (dismissedRef.current === null) dismissedRef.current = loadDismissed(dismissedKey)

  const connectionRef = useRef(connection)
  connectionRef.current = connection
  const normalizeRef = useRef(normalize)
  normalizeRef.current = normalize
  const onAppliedRef = useRef(onApplied)
  onAppliedRef.current = onApplied

  const etagRef = useRef<string | null>(null)
  const etagKeyRef = useRef(`${connection.serverUrl}\n${connection.token}`)
  const lastModeRef = useRef<SyncMode>(connection.mode)
  const inFlightRef = useRef<Promise<void> | null>(null)
  const rerunRef = useRef(false)
  const migratedRef = useRef(false)

  const report = useCallback((patch: Partial<DomainSyncStatus>) => {
    connectionRef.current.reportStatus(domain, patch)
  }, [domain])

  const commitItems = useCallback((next: T[]) => {
    itemsRef.current = next
    setItems(next)
    writeStorage(storageKey, JSON.stringify(next))
  }, [storageKey])

  const persistOutbox = useCallback((next: Outbox<T>) => {
    outboxRef.current = next
    writeStorage(outboxKey, JSON.stringify(next))
    report({ outboxCount: outboxSize(next) })
  }, [outboxKey, report])

  const persistDismissed = useCallback((next: Record<string, number>) => {
    dismissedRef.current = next
    writeStorage(dismissedKey, JSON.stringify(next))
  }, [dismissedKey])

  const setPending = useCallback((value: PendingChanges<T> | null) => {
    pendingRef.current = value
    setPendingState(value)
  }, [])

  const emit = useCallback((added: number, updated: number, deleted: number, applied: number, pendingChange: boolean) => {
    if (applied <= 0) return
    onAppliedRef.current?.({ domain, added, updated, deleted, applied, pending: pendingChange })
  }, [domain])

  const applySnapshot = useCallback((remote: RemoteSnapshot<T>, mode: SyncMode) => {
    const before = itemsRef.current
    const diff = diffRemote(before, remote.items, remote.deleted)

    if (mode === 'manual') {
      const visible = filterPending(diff, dismissedRef.current ?? {})
      const next = visible.count > 0 ? visible : null
      const changed = pendingSignature(next) !== pendingSignature(pendingRef.current)
      setPending(next)
      report({ pendingCount: visible.count })
      if (changed && next) emit(diff.addedCount, diff.updatedCount, diff.deletedCount, visible.count, true)
      return
    }

    if (mode === 'paused') {
      setPending(null)
      report({ pendingCount: 0 })
      return
    }

    const merged = overlayOutbox(
      mergeCollections(before, remote.items, remote.deleted),
      outboxRef.current ?? emptyOutbox<T>(),
    )
    if (JSON.stringify(merged) !== JSON.stringify(before)) commitItems(merged)
    setPending(null)
    report({ pendingCount: 0 })
    emit(diff.addedCount, diff.updatedCount, diff.deletedCount, diff.count, false)
  }, [commitItems, emit, report, setPending])

  const syncPass = useCallback(async () => {
    const { serverUrl, token, mode } = connectionRef.current
    if (!serverUrl) return

    const configKey = `${serverUrl}\n${token}`
    const passKey = `${configKey}\n${mode}`
    const isPassCurrent = () => {
      const live = connectionRef.current
      return `${live.serverUrl}\n${live.token}\n${live.mode}` === passKey
    }

    if (etagKeyRef.current !== configKey) {
      etagRef.current = null
      etagKeyRef.current = configKey
      remoteRef.current = null
      setPending(null)
      report({ pendingCount: 0 })
    }

    if (lastModeRef.current !== mode) {
      lastModeRef.current = mode
      etagRef.current = null
      if (mode !== 'manual') {
        setPending(null)
        report({ pendingCount: 0 })
      }
    }

    if (mode === 'auto' && remoteRef.current) {
      applySnapshot(remoteRef.current, 'auto')
      remoteRef.current = null
    }
    if (mode === 'paused' && remoteRef.current) {
      remoteRef.current = null
    }

    try {
      const outgoing = outboxRef.current ?? emptyOutbox<T>()
      if (hasOutboxChanges(outgoing)) {
        const sent: Outbox<T> = {
          upserts: { ...outgoing.upserts },
          deleted: { ...outgoing.deleted },
        }
        const res = await syncFetch(serverUrl, endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            [field]: Object.values(sent.upserts),
            deleted: sent.deleted,
          }),
        }, REQUEST_TIMEOUT_MS + 1000, token)
        if (!isPassCurrent()) return

        if (res.status === 401) {
          report({ online: false, authRequired: true, error: 'Emparejamiento requerido' })
          return
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)

        const data = await res.json()
        const remote = parseRemote(data, field, normalizeRef.current)
        const cleared = clearSentOutbox(outboxRef.current ?? emptyOutbox<T>(), sent)
        persistOutbox(cleared)
        etagRef.current = res.headers.get('etag')
        etagKeyRef.current = configKey
        remoteRef.current = mode === 'manual' ? remote : null
        applySnapshot(remote, mode)
        report({
          online: true,
          lastSync: Date.now(),
          error: null,
          authRequired: false,
          pendingCount: pendingRef.current?.count ?? 0,
        })
        return
      }

      const headers: Record<string, string> = {}
      if (etagRef.current) headers['If-None-Match'] = etagRef.current
      const res = await syncFetch(serverUrl, endpoint, { headers }, REQUEST_TIMEOUT_MS - 1000, token)
      if (!isPassCurrent()) return
      if (res.status === 401) {
        report({ online: false, authRequired: true, error: 'Emparejamiento requerido' })
        return
      }
      if (res.status === 304) {
        report({
          online: true,
          lastSync: Date.now(),
          error: null,
          authRequired: false,
          pendingCount: pendingRef.current?.count ?? 0,
        })
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      const data = await res.json()
      const remote = parseRemote(data, field, normalizeRef.current)
      etagRef.current = res.headers.get('etag')
      etagKeyRef.current = configKey
      remoteRef.current = mode === 'manual' ? remote : null
      applySnapshot(remote, mode)
      report({
        online: true,
        lastSync: Date.now(),
        error: null,
        authRequired: false,
        pendingCount: pendingRef.current?.count ?? 0,
      })
    } catch {
      if (!isPassCurrent()) return
      report({ online: false, authRequired: false, error: 'No se pudo conectar con el servidor' })
    }
  }, [applySnapshot, endpoint, field, persistOutbox, report, setPending])

  const runSync = useCallback(function runSyncInternal(): Promise<void> {
    if (!connectionRef.current.serverUrl) return Promise.resolve()
    if (inFlightRef.current) {
      rerunRef.current = true
      return inFlightRef.current
    }

    const task = (async () => {
      report({ syncing: true })
      try {
        while (true) {
          rerunRef.current = false
          await syncPass()
          if (!rerunRef.current || !connectionRef.current.serverUrl) break
        }
      } finally {
        report({ syncing: false })
      }
    })()

    let tracked: Promise<void>
    tracked = task.finally(() => {
      if (inFlightRef.current === tracked) inFlightRef.current = null
      if (rerunRef.current && connectionRef.current.serverUrl) {
        rerunRef.current = false
        queueMicrotask(() => { void runSyncInternal() })
      }
    })
    inFlightRef.current = tracked
    return tracked
  }, [report, syncPass])

  const triggerSync = useCallback(() => {
    if (connectionRef.current.serverUrl) void runSync()
  }, [runSync])

  useEffect(() => {
    if (migratedRef.current) return
    migratedRef.current = true
    if (readStorage(outboxKey) === null) {
      const seeded = emptyOutbox<T>()
      for (const item of itemsRef.current) seeded.upserts[item.id] = item
      persistOutbox(seeded)
    }
    report({
      outboxCount: outboxSize(outboxRef.current ?? emptyOutbox<T>()),
      pendingCount: pendingRef.current?.count ?? 0,
    })
  }, [outboxKey, persistOutbox, report])

  const configKey = `${connection.serverUrl}\n${connection.token}`
  const previousConfigKeyRef = useRef(configKey)
  useEffect(() => {
    if (previousConfigKeyRef.current === configKey) return
    previousConfigKeyRef.current = configKey
    etagRef.current = null
    etagKeyRef.current = ''
    remoteRef.current = null
    dismissedRef.current = {}
    writeStorage(dismissedKey, '{}')
    if (pendingRef.current) {
      setPending(null)
      report({ pendingCount: 0 })
    }
  }, [configKey, dismissedKey, report, setPending])

  useEffect(() => {
    const { serverUrl, token, mode } = connection
    if (!serverUrl) return
    let disposed = false
    const tick = () => {
      if (disposed) return
      void runSync()
    }
    tick()
    const interval = setInterval(tick, POLL_MS)
    const onVisibility = () => { if (document.visibilityState === 'visible') tick() }
    const onOnline = () => tick()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('online', onOnline)
    return () => {
      disposed = true
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('online', onOnline)
    }
  }, [connection.serverUrl, connection.token, connection.mode, runSync])

  useEffect(() => {
    if ((connection.changeRevision ?? 0) > 0 && connection.serverUrl) triggerSync()
  }, [connection.changeRevision, connection.serverUrl, triggerSync])

  const addItem = useCallback((item: T) => {
    commitItems([...itemsRef.current, item])
    persistOutbox(queueUpsert(outboxRef.current ?? emptyOutbox<T>(), item))
    triggerSync()
    return item
  }, [commitItems, persistOutbox, triggerSync])

  const updateItem = useCallback((id: string, patch: Partial<T>): T | undefined => {
    const base = itemsRef.current.find(item => item.id === id)
    if (!base) return undefined
    const updated = {
      ...base,
      ...patch,
      id,
      updated: Math.max(Date.now(), (base.updated ?? 0) + 1),
    } as T
    commitItems(itemsRef.current.map(item => item.id === id ? updated : item))
    persistOutbox(queueUpsert(outboxRef.current ?? emptyOutbox<T>(), updated))
    triggerSync()
    return updated
  }, [commitItems, persistOutbox, triggerSync])

  const deleteItem = useCallback((id: string) => {
    const base = itemsRef.current.find(item => item.id === id)
    if (!base) return
    const timestamp = Math.max(Date.now(), (base.updated ?? 0) + 1)
    commitItems(itemsRef.current.filter(item => item.id !== id))
    persistOutbox(queueDelete(outboxRef.current ?? emptyOutbox<T>(), id, timestamp))
    triggerSync()
  }, [commitItems, persistOutbox, triggerSync])

  const deleteMany = useCallback((ids: string[]) => {
    const toDelete = new Set(ids)
    if (toDelete.size === 0) return
    const now = Date.now()
    let nextOutbox = outboxRef.current ?? emptyOutbox<T>()
    for (const item of itemsRef.current) {
      if (!toDelete.has(item.id)) continue
      nextOutbox = queueDelete(nextOutbox, item.id, Math.max(now, (item.updated ?? 0) + 1))
    }
    commitItems(itemsRef.current.filter(item => !toDelete.has(item.id)))
    persistOutbox(nextOutbox)
    triggerSync()
  }, [commitItems, persistOutbox, triggerSync])

  const applyPending = useCallback((selectedIds?: string[]): number => {
    const remote = remoteRef.current
    if (!remote) return 0
    const dismissed = dismissedRef.current ?? {}
    const current = filterPending(diffRemote(itemsRef.current, remote.items, remote.deleted), dismissed)
    const selected = selectedIds === undefined ? null : new Set(selectedIds)
    const beforeById = new Map(itemsRef.current.map(item => [item.id, item]))

    let added = 0
    let updated = 0
    let deleted = 0
    for (const item of current.upserts) {
      if (selected !== null && !selected.has(item.id)) continue
      if (beforeById.has(item.id)) updated += 1
      else added += 1
    }
    for (const id of Object.keys(current.deleted)) {
      if (selected === null || selected.has(id)) deleted += 1
    }

    const result = applyRemoteSelection(itemsRef.current, remote, selectedIds)
    if (result.applied > 0) commitItems(result.items)
    const remaining = filterPending(diffRemote(result.items, remote.items, remote.deleted), dismissed)
    setPending(remaining.count > 0 ? remaining : null)
    report({ pendingCount: remaining.count })
    emit(added, updated, deleted, result.applied, false)
    return result.applied
  }, [commitItems, emit, report, setPending])

  const dismissPending = useCallback((selectedIds?: string[]): number => {
    const remote = remoteRef.current
    if (!remote) return 0
    const dismissed = dismissedRef.current ?? {}
    const current = filterPending(diffRemote(itemsRef.current, remote.items, remote.deleted), dismissed)
    const selected = selectedIds === undefined ? null : new Set(selectedIds)
    const nextDismissed = { ...dismissed }
    let count = 0
    for (const item of current.upserts) {
      if (selected !== null && !selected.has(item.id)) continue
      nextDismissed[item.id] = item.updated ?? 0
      count += 1
    }
    for (const [id, timestamp] of Object.entries(current.deleted)) {
      if (selected !== null && !selected.has(id)) continue
      nextDismissed[id] = timestamp
      count += 1
    }
    if (count > 0) persistDismissed(nextDismissed)
    const remaining = filterPending(diffRemote(itemsRef.current, remote.items, remote.deleted), nextDismissed)
    setPending(remaining.count > 0 ? remaining : null)
    report({ pendingCount: remaining.count })
    return count
  }, [persistDismissed, report, setPending])

  const syncNow = useCallback((): Promise<void> => runSync(), [runSync])

  return {
    items,
    pending,
    pendingCount: pending?.count ?? 0,
    addItem,
    updateItem,
    deleteItem,
    deleteMany,
    applyPending,
    dismissPending,
    syncNow,
  }
}
