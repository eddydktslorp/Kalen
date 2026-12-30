import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const dataDir = mkdtempSync(path.join(os.tmpdir(), 'kalen-test-'))
const port = 43179
const origin = `http://127.0.0.1:${port}`
let child
let pin
let token

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

async function request(route, options = {}) {
  const headers = { ...(options.headers || {}) }
  if (options.body !== undefined) headers['content-type'] = 'application/json'
  if (options.token) headers['x-kalen-token'] = options.token
  return fetch(origin + route, {
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
}

before(async () => {
  child = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), KALEN_DATA_DIR: dataDir, KALEN_FRONTEND_DIST: path.join(root, '..', 'frontend', 'dist') },
    stdio: 'ignore',
  })
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(`${origin}/api/ping`)
      if (response.ok) return
    } catch {}
    await wait(100)
  }
  throw new Error('El servidor de pruebas no arrancó')
})

after(async () => {
  if (child && !child.killed) child.kill()
  await wait(100)
  rmSync(dataDir, { recursive: true, force: true })
})

test('ping, estado del dueño y emparejamiento con pase de un uso', async () => {
  const ping = await (await request('/api/ping')).json()
  assert.equal(ping.ok, true)
  assert.equal(ping.server, 'Kalen')
  assert.equal(ping.requiresPairing, false)

  const owner = await (await request('/api/pair/status')).json()
  assert.equal(owner.owner, true)
  assert.match(owner.pin, /^\d{6}$/)
  assert.ok(owner.ownerToken)
  pin = owner.pin
  token = owner.ownerToken

  assert.equal((await request('/api/pair', { method: 'POST', body: { pin: '000000' } })).status, 403)
  const paired = await (await request('/api/pair', { method: 'POST', body: { pin } })).json()
  assert.equal(paired.ok, true)
  assert.equal(paired.token, token)
  const rotated = await (await request('/api/pair/status')).json()
  assert.notEqual(rotated.pin, pin)
  assert.equal(rotated.paired, true)
  assert.equal((await request('/api/pair', { method: 'POST', body: { pin } })).status, 403)
})

test('eventos: autorización, POST idempotente y ETag condicional', async () => {
  assert.equal((await request('/api/events')).status, 401)
  assert.equal((await request('/api/events', { token: 'incorrecto' })).status, 401)
  const empty = await request('/api/events', { token })
  assert.equal(empty.status, 200)
  assert.deepEqual((await empty.json()).events, [])

  const event = { id: 'ev-prueba', title: 'Examen', updated: 10, created: 10 }
  const created = await request('/api/events', { method: 'POST', token, body: { events: [event] } })
  assert.equal(created.status, 200)
  const createdBody = await created.json()
  assert.equal(createdBody.count, 1)
  assert.equal(createdBody.events[0].title, 'Examen')

  await request('/api/events', { method: 'POST', token, body: { events: [event] } })
  const list = await request('/api/events', { token })
  const listBody = await list.json()
  assert.equal(listBody.events.length, 1)
  const etag = list.headers.get('etag')
  assert.ok(etag)
  const notModified = await request('/api/events', { token, headers: { 'if-none-match': etag } })
  assert.equal(notModified.status, 304)

  const edited = { ...event, title: 'Examen final', updated: 20 }
  const updated = await (await request('/api/events', { method: 'POST', token, body: { events: [edited] } })).json()
  assert.equal(updated.events[0].title, 'Examen final')
})

test('tombstones LWW: un cambio viejo no resucita y uno nuevo sí', async () => {
  const old = { id: 'ev-prueba', title: 'Cambio viejo', updated: 19, created: 19 }
  const oldResult = await (await request('/api/events', { method: 'POST', token, body: { events: [old] } })).json()
  assert.equal(oldResult.events[0].title, 'Examen final')
  const deleted = await (await request('/api/events', { method: 'POST', token, body: { events: [], deleted: { 'ev-prueba': 25 } } })).json()
  assert.deepEqual(deleted.events, [])
  assert.equal(deleted.deleted['ev-prueba'], 25)
  const stale = await (await request('/api/events', { method: 'POST', token, body: { events: [{ ...old, updated: 25 }] } })).json()
  assert.deepEqual(stale.events, [])
  const revived = await (await request('/api/events', { method: 'POST', token, body: { events: [{ ...old, title: 'Resucitado', updated: 30 }] } })).json()
  assert.equal(revived.events[0].title, 'Resucitado')
  assert.equal(revived.deleted['ev-prueba'], undefined)
})

test('el QR de apoyo se sirve como imagen PNG y no como HTML', async () => {
  const response = await request('/support/yape-qr.png')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') || '', /^image\/png/)
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.ok(bytes.length > 1000)
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
})

test('desemparejar revoca el token anterior y genera un pase nuevo', async () => {
  const before = await (await request('/api/pair/status')).json()
  const result = await (await request('/api/pair/unpair', { method: 'POST', token })).json()
  assert.equal(result.paired, false)
  assert.notEqual(result.pin, before.pin)
  const after = await (await request('/api/pair/status')).json()
  assert.equal(after.paired, false)
  assert.equal(after.owner, true)
  assert.notEqual(after.ownerToken, token)
  assert.equal((await request('/api/events', { token })).status, 401)
  assert.equal((await request('/api/events', { token: after.ownerToken })).status, 200)
})
