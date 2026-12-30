import assert from 'node:assert/strict'
import {
  applyRemoteSelection,
  applyTombstones,
  clearSentOutbox,
  diffRemote,
  emptyOutbox,
  hasOutboxChanges,
  mergeCollections,
  normalizeServerUrl,
  overlayOutbox,
  parseOutbox,
  parseTombstones,
  queueDelete,
  queueUpsert,
} from '../src/lib/syncCore.ts'

const item = (id, updated, created = updated, title = id) => ({ id, updated, created, title })

assert.equal(normalizeServerUrl(' 192.168.1.20:3100/ '), 'http://192.168.1.20:3100')
assert.equal(normalizeServerUrl('https://kalen.local:3100/api?x=1'), 'https://kalen.local:3100')
assert.equal(normalizeServerUrl('ftp://kalen.local'), null)
assert.equal(normalizeServerUrl('http://user:pass@kalen.local'), null)
assert.equal(normalizeServerUrl(''), null)

assert.deepEqual(parseTombstones({ a: 10, cero: 0, mal: 'x' }), { a: 10 })
assert.deepEqual(parseTombstones('[1,2]'), {})
assert.deepEqual(parseOutbox('{roto'), emptyOutbox())
assert.deepEqual(parseOutbox(JSON.stringify({ upserts: { a: item('a', 1), b: { id: 'otro' } }, deleted: { c: 2 } })).upserts, { a: item('a', 1) })

const local = [item('viejo', 1), item('empate', 5, 10), item('resucitar', 2)]
const remote = [item('nuevo', 1), item('viejo', 2), item('empate', 5, 11), item('resucitar', 3)]
const merged = mergeCollections(local, remote, { borrado: 9 })
assert.deepEqual(merged.map(entry => entry.id).sort(), ['empate', 'nuevo', 'resucitar', 'viejo'])
assert.equal(merged.find(entry => entry.id === 'empate').created, 11)
assert.deepEqual(applyTombstones([item('a', 4), item('a-borrado', 3)], { 'a-borrado': 3 }).map(entry => entry.id), ['a'])

const changes = diffRemote(
  [item('local', 4), item('borrar', 3), item('vigente', 9, 1)],
  [item('local', 5), item('agregar', 2)],
  { borrar: 3, vigente: 9 },
)
assert.equal(changes.count, 4)
assert.equal(changes.addedCount, 1)
assert.equal(changes.updatedCount, 1)
assert.equal(changes.deletedCount, 2)
assert.deepEqual(changes.upserts.map(entry => entry.id).sort(), ['agregar', 'local'])
assert.deepEqual(changes.deleted, { borrar: 3, vigente: 9 })

const remoteSnapshot = { items: [item('a', 5), item('b', 3)], deleted: {} }
const partial = applyRemoteSelection([item('a', 1), item('b', 1)], remoteSnapshot, ['a'])
assert.deepEqual(partial.items.map(entry => entry.id).sort(), ['a', 'b'])
assert.equal(partial.items.find(entry => entry.id === 'a').updated, 5)
assert.equal(partial.pending.count, 1)
assert.equal(partial.pending.upserts[0].id, 'b')
const all = applyRemoteSelection([item('a', 1), item('b', 1)], remoteSnapshot)
assert.equal(all.applied, 2)
assert.equal(all.pending.count, 0)

let outbox = emptyOutbox()
outbox = queueUpsert(outbox, item('a', 2))
outbox = queueUpsert(outbox, item('a', 3))
assert.equal(outbox.upserts.a.updated, 3)
assert.deepEqual(overlayOutbox([item('a', 1), item('b', 1)], outbox).map(entry => entry.id), ['a', 'b'])
outbox = queueDelete(outbox, 'a', 4)
assert.equal(outbox.upserts.a, undefined)
assert.equal(outbox.deleted.a, 4)
assert.equal(hasOutboxChanges(outbox), true)
assert.equal(hasOutboxChanges(emptyOutbox()), false)

const sent = { upserts: { a: item('a', 4) }, deleted: { b: 8 } }
const current = { upserts: { a: item('a', 5), c: item('c', 1) }, deleted: { b: 8 } }
const cleared = clearSentOutbox(current, sent)
assert.equal(cleared.upserts.a.updated, 5)
assert.equal(cleared.upserts.c.updated, 1)
assert.deepEqual(cleared.deleted, {})
assert.deepEqual(clearSentOutbox(sent, sent), emptyOutbox())

console.log('syncCore: 8 pruebas correctas')
