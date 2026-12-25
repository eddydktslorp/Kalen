
export interface SyncEntity {
  id: string
  created?: number
  updated?: number
}

export type Tombstones = Record<string, number>

export interface RemoteSnapshot<T extends SyncEntity> {
  items: T[]
  deleted: Tombstones
}

export interface PendingChanges<T extends SyncEntity> extends RemoteSnapshot<T> {
  upserts: T[]
  count: number
  addedCount: number
  updatedCount: number
  deletedCount: number
}

export interface Outbox<T extends SyncEntity> {
  upserts: Record<string, T>
  deleted: Tombstones
}

export function emptyOutbox<T extends SyncEntity>(): Outbox<T> {
  return { upserts: {}, deleted: {} }
}
export function normalizeServerUrl(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  const withScheme = /^[a-z][a-z\d+\-.]*:\/\//i.test(value) ? value : `http://${value}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname || url.username || url.password) return null
    return `${url.protocol}//${url.host}`
  } catch {
    return null
  }
}

export function parseTombstones(value: unknown): Tombstones {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: Tombstones = {}
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    const ts = Number(raw)
    if (id && Number.isFinite(ts) && ts > 0) result[id] = ts
  }
  return result
}

export function parseOutbox<T extends SyncEntity>(raw: string | null): Outbox<T> {
  if (!raw) return emptyOutbox<T>()
  try {
    const value = JSON.parse(raw) as { upserts?: unknown; deleted?: unknown }
    const upserts: Record<string, T> = {}
    if (value?.upserts && typeof value.upserts === 'object' && !Array.isArray(value.upserts)) {
      for (const [id, item] of Object.entries(value.upserts as Record<string, unknown>)) {
        const candidate = item as T
        if (candidate && typeof candidate.id === 'string' && candidate.id === id) upserts[id] = candidate
      }
    }
    return { upserts, deleted: parseTombstones(value?.deleted) }
  } catch {
    return emptyOutbox<T>()
  }
}

function isNewer<T extends SyncEntity>(candidate: T, previous: T): boolean {
  const nextUpdated = candidate.updated ?? 0
  const prevUpdated = previous.updated ?? 0
  if (nextUpdated !== prevUpdated) return nextUpdated > prevUpdated
  return (candidate.created ?? 0) > (previous.created ?? 0)
}

function tombstoneBlocks<T extends SyncEntity>(item: T, deleted: Tombstones): boolean {
  const tomb = deleted[item.id]
  return typeof tomb === 'number' && (item.updated ?? 0) <= tomb
}

export function applyTombstones<T extends SyncEntity>(items: T[], deleted: Tombstones): T[] {
  if (Object.keys(deleted).length === 0) return items
  return items.filter(item => !tombstoneBlocks(item, deleted))
}
export function mergeCollections<T extends SyncEntity>(
  existing: T[],
  incoming: T[],
  deleted: Tombstones = {},
): T[] {
  const map = new Map<string, T>()
  for (const item of existing) map.set(item.id, item)
  for (const item of incoming) {
    if (tombstoneBlocks(item, deleted)) continue
    const previous = map.get(item.id)
    if (!previous || isNewer(item, previous)) map.set(item.id, item)
  }
  return applyTombstones(Array.from(map.values()), deleted)
}
export function overlayOutbox<T extends SyncEntity>(items: T[], outbox: Outbox<T>): T[] {
  const merged = mergeCollections(items, Object.values(outbox.upserts))
  return applyTombstones(merged, outbox.deleted)
}

export function normalizePending<T extends SyncEntity>(
  diff: Omit<PendingChanges<T>, 'count' | 'deletedCount'> & { deletedCount?: number },
): PendingChanges<T> {
  const deletedCount = diff.deletedCount ?? Object.keys(diff.deleted).length
  return { ...diff, deletedCount, count: diff.upserts.length + deletedCount }
}

export function diffRemote<T extends SyncEntity>(
  local: T[],
  remote: T[],
  remoteDeleted: Tombstones = {},
): PendingChanges<T> {
  const localById = new Map(local.map(item => [item.id, item]))
  const remoteById = new Map(remote.map(item => [item.id, item]))
  const added: T[] = []
  const updated: T[] = []
  for (const item of remote) {
    if (tombstoneBlocks(item, remoteDeleted)) continue
    const previous = localById.get(item.id)
    if (!previous) added.push(item)
    else if (isNewer(item, previous)) updated.push(item)
  }
  const deleted: Tombstones = {}
  for (const item of local) {
    const tomb = remoteDeleted[item.id]
    if (typeof tomb !== 'number' || (item.updated ?? 0) > tomb) continue
    const remoteItem = remoteById.get(item.id)
    if (remoteItem && (remoteItem.updated ?? 0) > tomb) continue
    deleted[item.id] = tomb
  }
  return normalizePending({
    items: [...added, ...updated],
    upserts: [...added, ...updated],
    deleted,
    addedCount: added.length,
    updatedCount: updated.length,
    deletedCount: Object.keys(deleted).length,
  })
}
export function applyRemoteSelection<T extends SyncEntity>(
  local: T[],
  remote: RemoteSnapshot<T>,
  selectedIds?: Iterable<string>,
): { items: T[]; pending: PendingChanges<T>; applied: number } {
  const current = diffRemote(local, remote.items, remote.deleted)
  const selected = selectedIds === undefined ? null : new Set(selectedIds)
  const upserts = current.upserts.filter(item => selected === null || selected.has(item.id))
  const deleted: Tombstones = {}
  for (const [id, ts] of Object.entries(current.deleted)) {
    if (selected === null || selected.has(id)) deleted[id] = ts
  }
  const items = mergeCollections(local, upserts, deleted)
  const pending = diffRemote(items, remote.items, remote.deleted)
  return { items, pending, applied: upserts.length + Object.keys(deleted).length }
}

export function outboxSize<T extends SyncEntity>(outbox: Outbox<T>): number {
  return Object.keys(outbox.upserts).length + Object.keys(outbox.deleted).length
}

export function queueUpsert<T extends SyncEntity>(outbox: Outbox<T>, item: T): Outbox<T> {
  const deleted = { ...outbox.deleted }
  delete deleted[item.id]
  return { upserts: { ...outbox.upserts, [item.id]: item }, deleted }
}

export function queueDelete<T extends SyncEntity>(outbox: Outbox<T>, id: string, timestamp: number): Outbox<T> {
  const upserts = { ...outbox.upserts }
  delete upserts[id]
  const deleted = { ...outbox.deleted }
  deleted[id] = Math.max(deleted[id] ?? 0, timestamp)
  return { upserts, deleted }
}

export function clearSentOutbox<T extends SyncEntity>(current: Outbox<T>, sent: Outbox<T>): Outbox<T> {
  const upserts = { ...current.upserts }
  for (const [id, item] of Object.entries(sent.upserts)) {
    const latest = upserts[id]
    if (latest && JSON.stringify(latest) === JSON.stringify(item)) delete upserts[id]
  }
  const deleted = { ...current.deleted }
  for (const [id, ts] of Object.entries(sent.deleted)) {
    if (deleted[id] === ts) delete deleted[id]
  }
  return { upserts, deleted }
}

export function hasOutboxChanges<T extends SyncEntity>(outbox: Outbox<T>): boolean {
  return outboxSize(outbox) > 0
}
