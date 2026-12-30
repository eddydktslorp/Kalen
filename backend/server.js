
import Fastify from 'fastify'
import cors from '@fastify/cors'
import fs from 'fs/promises'
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'fs'
import path from 'path'
import os from 'os'
import crypto from 'crypto'
import { fileURLToPath } from 'url'

const __dirname = (() => {
  try { if (typeof __filename !== 'undefined') return path.dirname(__filename) } catch { /* noop */ }
  try { if (typeof import.meta !== 'undefined' && import.meta.url) return path.dirname(fileURLToPath(import.meta.url)) } catch { /* noop */ }
  return process.cwd()
})()
const PORT = Number(process.env.PORT) || 3000
const IS_PKG = typeof process.pkg !== 'undefined'
const RUNTIME_DIR = IS_PKG ? path.dirname(process.execPath) : __dirname
const DATA_DIR = process.env.KALEN_DATA_DIR
  ? path.resolve(process.env.KALEN_DATA_DIR)
  : IS_PKG ? path.join(RUNTIME_DIR, 'data') : path.join(__dirname, 'data')
const DATA_FILE = path.join(DATA_DIR, 'eventos.json')
const PERIODS_FILE = path.join(DATA_DIR, 'periodos.json')
const SCHEDULE_FILE = path.join(DATA_DIR, 'horario.json')
const PAIR_FILE = path.join(DATA_DIR, 'pairing.json')
function detectFrontendDist() {
  const candidates = []
  if (process.env.KALEN_FRONTEND_DIST) candidates.push(process.env.KALEN_FRONTEND_DIST)
  if (process.resourcesPath) candidates.push(path.join(process.resourcesPath, 'frontend-dist'))
  if (IS_PKG) candidates.push(path.join(RUNTIME_DIR, 'frontend-dist'))
  candidates.push(path.join(__dirname, '..', 'frontend', 'dist'))
  for (const c of candidates) { if (existsSync(path.join(c, 'index.html'))) return c }
  return candidates[0]
}
const FRONTEND_DIST = detectFrontendDist()
let SERVER_ID = process.env.KALEN_SERVER_ID || ''
const MAX_ITEMS_PER_REQUEST = 5000

let pairing = { pin: '', token: '', paired: false, serverId: '', revoked: false }

function loadPairing() {
  try {
    const raw = JSON.parse(readFileSync(PAIR_FILE, 'utf8'))
    if (raw && typeof raw === 'object') {
      pairing = {
        pin: String(raw.pin || ''),
        token: String(raw.token || ''),
        paired: !!raw.paired,
        serverId: String(raw.serverId || ''),
        revoked: !!raw.revoked,
      }
    }
  } catch { /* noop */ }
  if (!pairing.token) pairing.token = crypto.randomBytes(16).toString('hex')
  if (!pairing.pin || pairing.pin.length !== 6) pairing.pin = String(Math.floor(100000 + Math.random() * 900000))
  if (process.env.KALEN_SERVER_ID) SERVER_ID = process.env.KALEN_SERVER_ID
  else if (pairing.serverId) SERVER_ID = pairing.serverId
  else {
    SERVER_ID = `kalen-${os.hostname()}-${crypto.randomBytes(3).toString('hex')}`
    pairing.serverId = SERVER_ID
  }
  savePairing()
}
function savePairing() {
  try { writeFileSync(PAIR_FILE, JSON.stringify(pairing, null, 2)) } catch { /* noop */ }
}
function regeneratePin() { pairing.pin = String(Math.floor(100000 + Math.random() * 900000)); savePairing() }
async function requireToken(req, reply) {
  if (!pairing.paired && !pairing.revoked) return
  const token = req.headers['x-kalen-token']
  if (token !== pairing.token) {
    return reply.code(401).send({ ok: false, error: 'No emparejado' })
  }
}

const LOCAL_ORIGIN_RE = /^(?:https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?|capacitor:\/\/localhost)$/
function isLoopback(address) {
  const raw = String(address || '')
  return raw === '::1' || raw.startsWith('127.') || raw.startsWith('::ffff:127.')
}
function isOwnerRequest(req) {
  const remote = req.ip || req.socket?.remoteAddress || ''
  if (!isLoopback(remote)) return false
  const origin = req.headers.origin
  return !origin || LOCAL_ORIGIN_RE.test(origin)
}
function isAllowedCorsOrigin(origin) {
  return !origin || LOCAL_ORIGIN_RE.test(origin)
}
function computeEtag(seed) {
  return `"${crypto.createHash('sha1').update(JSON.stringify(seed)).digest('base64url')}"`
}
function sendSnapshot(req, reply, payload, etagSeed) {
  const etag = computeEtag(etagSeed)
  reply.header('ETag', etag).header('Cache-Control', 'no-store')
  if (req.method === 'GET' && req.headers['if-none-match'] === etag) {
    return reply.code(304).send()
  }
  return reply.send(payload)
}
function getLocalIPs() {
  const ips = []
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const iface of ifaces ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) ips.push(iface.address)
    }
  }
  return ips
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true })
  for (const [file, empty] of [[DATA_FILE, { events: [], deleted: {}, lastSync: null }], [PERIODS_FILE, { periods: [], deleted: {}, lastSync: null }], [SCHEDULE_FILE, { blocks: [], deleted: {}, lastSync: null }]]) {
    try { await fs.access(file) } catch { await fs.writeFile(file, JSON.stringify(empty, null, 2)) }
  }
}

class FileStore {
  constructor(file, defaultData) { this.file = file; this.defaultData = defaultData; this.queue = Promise.resolve(); this.cache = null }
  async mutate(fn) {
    const run = async () => {
      const current = await this.#readFresh()
      const { data, changed } = await fn(current)
      if (!changed) return data
      await this.#writeAtomic(data); this.cache = { data, mtimeMs: Date.now() }; return data
    }
    const result = this.queue.then(run, run); this.queue = result.then(() => {}, () => {}); return result
  }
  async read() { return this.#readFresh() }
  async #readFresh() {
    try {
      const stat = await fs.stat(this.file)
      if (this.cache && this.cache.mtimeMs === stat.mtimeMs) return this.cache.data
      const raw = await fs.readFile(this.file, 'utf8'); const data = this.#normalize(JSON.parse(raw))
      this.cache = { data, mtimeMs: stat.mtimeMs }; return data
    } catch { const data = this.#normalize(this.defaultData); this.cache = { data, mtimeMs: 0 }; return data }
  }
  #normalize(data) {
    if (!data || typeof data !== 'object') return this.defaultData
    const deleted = (data.deleted && typeof data.deleted === 'object' && !Array.isArray(data.deleted)) ? data.deleted : {}
    if (Array.isArray(this.defaultData.events)) return { events: Array.isArray(data.events) ? data.events : [], deleted, lastSync: data.lastSync ?? null }
    if (Array.isArray(this.defaultData.blocks)) return { blocks: Array.isArray(data.blocks) ? data.blocks : [], deleted, lastSync: data.lastSync ?? null }
    return { periods: Array.isArray(data.periods) ? data.periods : [], deleted, lastSync: data.lastSync ?? null }
  }
  async #writeAtomic(data) {
    const tmp = `${this.file}.tmp`; await fs.writeFile(tmp, JSON.stringify(data, null, 2)); await fs.rename(tmp, this.file)
  }
}

const eventsStore = new FileStore(DATA_FILE, { events: [], deleted: {}, lastSync: null })
const periodsStore = new FileStore(PERIODS_FILE, { periods: [], deleted: {}, lastSync: null })
const scheduleStore = new FileStore(SCHEDULE_FILE, { blocks: [], deleted: {}, lastSync: null })
const readData = () => eventsStore.read()
const readPeriods = () => periodsStore.read()
const readSchedule = () => scheduleStore.read()

function mergeById(existing, incoming, deleted = {}, incomingDeleted = {}) {
  const map = new Map()
  for (const item of existing) map.set(item.id, item)
  const nextDeleted = { ...deleted }
  let changed = false
  for (const [id, rawTs] of Object.entries(incomingDeleted)) {
    const ts = Number(rawTs)
    if (!id || !Number.isFinite(ts) || ts <= 0) continue
    const currentTomb = nextDeleted[id]
    const previous = map.get(id)
    if (previous) {
      if (ts >= (previous.updated ?? 0)) {
        map.delete(id)
        if (typeof currentTomb !== 'number' || ts > currentTomb) nextDeleted[id] = ts
        changed = true
      }
      continue
    }
    if (typeof currentTomb !== 'number' || ts > currentTomb) {
      nextDeleted[id] = ts
      changed = true
    }
  }

  for (const item of incoming) {
    const tomb = nextDeleted[item.id]
    const uNew = item.updated ?? 0
    if (typeof tomb === 'number' && uNew <= tomb) continue
    if (typeof tomb === 'number' && uNew > tomb) {
      delete nextDeleted[item.id]
      changed = true
    }
    const prev = map.get(item.id)
    if (!prev) { map.set(item.id, item); changed = true; continue }
    const uPrev = prev.updated ?? 0
    if (uNew > uPrev) { map.set(item.id, item); changed = true; continue }
    if (uNew === uPrev && (item.created ?? 0) > (prev.created ?? 0)) {
      map.set(item.id, item)
      changed = true
    }
  }
  return { items: Array.from(map.values()), deleted: nextDeleted, changed }
}

const isValidPeriod = p => p && typeof p === 'object' && typeof p.id === 'string' && typeof p.title === 'string' && typeof p.start === 'string' && typeof p.end === 'string'
const isValidEvent = ev => ev && typeof ev === 'object' && typeof ev.id === 'string' && typeof ev.title === 'string'
const isValidBlock = b => b && typeof b === 'object' && typeof b.id === 'string' && typeof b.subject === 'string' && typeof b.startTime === 'string' && typeof b.endTime === 'string' && typeof b.day === 'number'
const app = Fastify({ logger: false, bodyLimit: 5 * 1024 * 1024 })
const streamClients = new Set()
function broadcastChange(domain) {
  for (const client of streamClients) {
    try { client.write(`data: ${domain}\n\n`) } catch { streamClients.delete(client) }
  }
}
function revokePairing() {
  pairing.paired = false
  pairing.revoked = true
  pairing.token = crypto.randomBytes(16).toString('hex')
  regeneratePin()
  savePairing()
  for (const client of streamClients) {
    try { client.write('data: unpair\n\n'); client.end() } catch { }
  }
  streamClients.clear()
}
async function setup() {
  await ensureDataDir()
  loadPairing()
  await app.register(cors, {
    origin: (origin, cb) => cb(null, isAllowedCorsOrigin(origin)),
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Kalen-Client', 'X-Kalen-Token', 'If-None-Match'],
    exposedHeaders: ['ETag'],
  })
}
app.get('/api/ping', async () => ({ ok: true, server: 'Kalen', version: '1.2.0', serverId: SERVER_ID, hostname: os.hostname(), time: new Date(), requiresPairing: pairing.paired || pairing.revoked }))
app.get('/api/pair/status', async (req, reply) => {
  const owner = isOwnerRequest(req)
  reply.header('Cache-Control', 'no-store')
  return {
    ok: true,
    serverId: SERVER_ID,
    paired: pairing.paired,
    pin: owner ? pairing.pin : null,
    owner,
    ...(owner ? { ownerToken: pairing.token } : {}),
  }
})
app.post('/api/pair', async (req, reply) => {
  const body = req.body ?? {}
  const pin = String(body.pin ?? '').trim()
  if (pin !== pairing.pin) return reply.code(403).send({ ok: false, error: 'Pase incorrecto' })
  pairing.paired = true
  pairing.revoked = false
  regeneratePin()
  savePairing()
  return reply.send({ ok: true, token: pairing.token, serverId: SERVER_ID })
})
app.post('/api/pair/reset', async (req, reply) => {
  if (!isOwnerRequest(req)) return reply.code(403).send({ ok: false, error: 'Solo el equipo servidor puede cambiar el emparejamiento' })
  const body = req.body ?? {}
  if (body.unpair) revokePairing()
  else {
    regeneratePin()
    savePairing()
  }
  return reply.send({ ok: true, pin: pairing.pin, paired: pairing.paired, ownerToken: pairing.token })
})
app.post('/api/pair/unpair', async (req, reply) => {
  const token = req.headers['x-kalen-token']
  const clientAllowed = (pairing.paired || pairing.revoked) && token === pairing.token
  if (!isOwnerRequest(req) && !clientAllowed) return reply.code(401).send({ ok: false, error: 'No emparejado' })
  revokePairing()
  return reply.send({ ok: true, pin: pairing.pin, paired: pairing.paired })
})
app.get('/api/events', { preHandler: requireToken }, async (req, reply) => {
  const data = await readData()
  const payload = { events: data.events, deleted: data.deleted ?? {}, lastSync: data.lastSync }
  return sendSnapshot(req, reply, payload, payload)
})
app.get('/api/periods', { preHandler: requireToken }, async (req, reply) => {
  const data = await readPeriods()
  const payload = { periods: data.periods, deleted: data.deleted ?? {}, lastSync: data.lastSync }
  return sendSnapshot(req, reply, payload, payload)
})
app.get('/api/schedule', { preHandler: requireToken }, async (req, reply) => {
  const data = await readSchedule()
  const payload = { blocks: data.blocks, deleted: data.deleted ?? {}, lastSync: data.lastSync }
  return sendSnapshot(req, reply, payload, payload)
})
app.get('/api/state', { preHandler: requireToken }, async (_req, reply) => {
  reply.header('Cache-Control', 'no-store')
  const [data, pdata, sdata] = await Promise.all([readData(), readPeriods(), readSchedule()])
  const evUpdated = data.events.reduce((m, e) => Math.max(m, e.updated ?? 0), 0)
  const perUpdated = pdata.periods.reduce((m, p) => Math.max(m, p.updated ?? 0), 0)
  const schUpdated = sdata.blocks.reduce((m, b) => Math.max(m, b.updated ?? 0), 0)
  const evDel = Object.values(data.deleted ?? {}).reduce((m, t) => Math.max(m, t ?? 0), 0)
  const perDel = Object.values(pdata.deleted ?? {}).reduce((m, t) => Math.max(m, t ?? 0), 0)
  const schDel = Object.values(sdata.deleted ?? {}).reduce((m, t) => Math.max(m, t ?? 0), 0)
  return { ok: true, serverId: SERVER_ID, count: data.events.length, periodsCount: pdata.periods.length, scheduleCount: sdata.blocks.length, deletedCount: Object.keys(data.deleted ?? {}).length, periodsDeletedCount: Object.keys(pdata.deleted ?? {}).length, scheduleDeletedCount: Object.keys(sdata.deleted ?? {}).length, lastSync: data.lastSync, latestUpdated: Math.max(evUpdated, perUpdated, schUpdated, evDel, perDel, schDel) }
})
app.get('/api/stream', async (req, reply) => {
  const token = typeof req.query?.token === 'string' ? req.query.token : ''
  if ((pairing.paired || pairing.revoked) && token !== pairing.token) return reply.code(401).send({ ok: false, error: 'No emparejado' })
  reply.hijack()
  const origin = req.headers.origin
  const headers = { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' }
  if (origin) headers['Access-Control-Allow-Origin'] = origin
  reply.raw.writeHead(200, headers)
  reply.raw.write('retry: 2000\n\n')
  streamClients.add(reply.raw)
  const ping = setInterval(() => {
    try { reply.raw.write(': ping\n\n') } catch { clearInterval(ping); streamClients.delete(reply.raw) }
  }, 15000)
  req.raw.on('close', () => {
    clearInterval(ping)
    streamClients.delete(reply.raw)
  })
})
async function handlePost(store, key, filterFn, req, reply) {
  const body = req.body ?? {}
  const raw = Array.isArray(body[key]) ? body[key] : null
  if (!raw) return reply.code(400).send({ ok: false, error: `Se esperaba { ${key}: [] }` })
  if (raw.length > MAX_ITEMS_PER_REQUEST) return reply.code(413).send({ ok: false, error: 'Demasiados Ã­tems' })

  const rawDeleted = body.deleted ?? {}
  if (!rawDeleted || typeof rawDeleted !== 'object' || Array.isArray(rawDeleted)) {
    return reply.code(400).send({ ok: false, error: 'deleted debe ser un objeto { id: timestamp }' })
  }
  if (Object.keys(rawDeleted).length > MAX_ITEMS_PER_REQUEST) {
    return reply.code(413).send({ ok: false, error: 'Demasiados cambios' })
  }
  const incomingDeleted = {}
  for (const [id, value] of Object.entries(rawDeleted)) {
    const ts = Number(value)
    if (id && Number.isFinite(ts) && ts > 0) incomingDeleted[id] = ts
  }

  const incoming = raw.filter(filterFn)
  const result = await store.mutate(data => {
    const merged = mergeById(data[key], incoming, data.deleted ?? {}, incomingDeleted)
    if (!merged.changed) return { data, changed: false }
    return {
      data: { [key]: merged.items, deleted: merged.deleted, lastSync: new Date().toISOString() },
      changed: true,
    }
  })
  broadcastChange(key === 'blocks' ? 'schedule' : key === 'periods' ? 'periods' : 'events')
  const payload = {
    ok: true,
    count: result[key].length,
    [key]: result[key],
    deleted: result.deleted ?? {},
    lastSync: result.lastSync,
  }
  const etagSeed = { [key]: result[key], deleted: result.deleted ?? {}, lastSync: result.lastSync }
  return sendSnapshot(req, reply, payload, etagSeed)
}
app.post('/api/events', { preHandler: requireToken }, (req, reply) => handlePost(eventsStore, 'events', isValidEvent, req, reply))
app.post('/api/periods', { preHandler: requireToken }, (req, reply) => handlePost(periodsStore, 'periods', isValidPeriod, req, reply))
app.post('/api/schedule', { preHandler: requireToken }, (req, reply) => handlePost(scheduleStore, 'blocks', isValidBlock, req, reply))

async function handleDelete(store, key, req, reply) {
  const { id } = req.params; const now = Date.now(); let removed = 0
  await store.mutate(data => {
    const before = data[key].length
    const items = data[key].filter(x => x.id !== id)
    removed = before - items.length
    const deleted = { ...(data.deleted ?? {}), [id]: now }
    if (removed === 0 && data.deleted?.[id] === now) return { data, changed: false }
    return { data: { [key]: items, deleted, lastSync: new Date().toISOString() }, changed: true }
  })
  broadcastChange(key === 'blocks' ? 'schedule' : key === 'periods' ? 'periods' : 'events')
  return reply.send({ ok: true, removed })
}
app.delete('/api/events/:id', { preHandler: requireToken }, (req, reply) => handleDelete(eventsStore, 'events', req, reply))
app.delete('/api/periods/:id', { preHandler: requireToken }, (req, reply) => handleDelete(periodsStore, 'periods', req, reply))
app.delete('/api/schedule/:id', { preHandler: requireToken }, (req, reply) => handleDelete(scheduleStore, 'blocks', req, reply))
const MIME = { '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const DIST_ROOT = path.resolve(FRONTEND_DIST)
function safeResolve(rel) {
  let decoded; try { decoded = decodeURIComponent(rel) } catch { return null }
  if (decoded.includes('\0')) return null
  const resolved = path.resolve(DIST_ROOT, decoded)
  if (resolved !== DIST_ROOT && !resolved.startsWith(DIST_ROOT + path.sep)) return null
  return resolved
}
async function serveFrontendIndex(reply) {
  const indexFile = path.join(DIST_ROOT, 'index.html')
  if (existsSync(indexFile)) { const html = await fs.readFile(indexFile, 'utf8'); return reply.type('text/html; charset=utf-8').send(html) }
  return reply.type('text/html; charset=utf-8').send('<html><body><h2>Kalen Server âœ“</h2><p>API en /api/events</p></body></html>')
}
app.get('/', async (req, reply) => serveFrontendIndex(reply))
async function serveDistDirectory(reply, directory, rel) {
  const filePath = safeResolve(path.join(directory, rel))
  if (!filePath) return reply.code(400).send({ error: 'Bad path' })
  if (existsSync(filePath)) { const ext = path.extname(filePath).toLowerCase(); return reply.type(MIME[ext] || 'application/octet-stream').send(createReadStream(filePath)) }
  return reply.code(404).send({ error: 'Not found' })
}
app.get('/assets/*', async (req, reply) => serveDistDirectory(reply, 'assets', req.params['*'] ?? ''))
app.get('/support/*', async (req, reply) => serveDistDirectory(reply, 'support', req.params['*'] ?? ''))
app.get('/:file', async (req, reply) => {
  const { file } = req.params; const filePath = safeResolve(file)
  if (!filePath || !existsSync(filePath)) return reply.callNotFound()
  const ext = path.extname(filePath).toLowerCase(); return reply.type(MIME[ext] || 'application/octet-stream').send(createReadStream(filePath))
})
app.setNotFoundHandler(async (req, reply) => {
  if (req.url.startsWith('/api/')) return reply.code(404).send({ ok: false, error: 'Not found' })
  return serveFrontendIndex(reply)
})
async function main() {
  await setup()
  try {
    await app.listen({ port: PORT, host: '0.0.0.0' })
    const ips = getLocalIPs()
    console.log(`\nKalen â€” Servidor local en puerto ${PORT}`)
    console.log(`  Laptop:   http://localhost:${PORT}`)
    ips.forEach(ip => console.log(`  Celular:  http://${ip}:${PORT}`))
    console.log(`  PIN de emparejamiento: ${pairing.pin}`)
    console.log(`  Datos: ${DATA_DIR}\n`)
  } catch (err) {
    console.error('Error al iniciar servidor:', err)
    if (IS_PKG) { try { await fs.writeFile(path.join(RUNTIME_DIR, 'kalen-error.log'), String(err && err.stack || err)) } catch { /* noop */ } }
    process.exit(1)
  }
}
main().catch(err => { console.error('Fallo fatal:', err); process.exit(1) })
