import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { downloadYapeQr } = await import('../src/lib/platform.ts')

let saved = 0
globalThis.window = { kalenNative: { saveYapeQr: () => { saved += 1; return true } } }
assert.equal(downloadYapeQr(), true)
assert.equal(saved, 1)

globalThis.window = {}
let link
globalThis.document = {
  createElement: () => ({
    click: () => { link.clicked = true },
    remove: () => { link.removed = true },
  }),
  body: { appendChild: (node) => { link = node } },
}
assert.equal(downloadYapeQr(), true)
assert.equal(link.href, '/support/yape-qr.png')
assert.equal(link.download, 'kalen-qr-yape.png')
assert.equal(link.clicked, true)
assert.equal(link.removed, true)

assert.equal(existsSync(resolve(root, 'public/support/yape-qr.png')), true)
const settings = readFileSync(resolve(root, 'src/components/SettingsView.tsx'), 'utf8')
assert.ok(settings.includes("aria-label=\"Descargar QR de Yape\""))
assert.ok(settings.includes('!getDesktop()?.isDesktop'))
const activity = readFileSync(resolve(root, 'android/app/src/main/java/app/kalen/calendar/MainActivity.java'), 'utf8')
assert.ok(activity.includes('public boolean saveYapeQr()'))
assert.ok(activity.includes('MediaStore.Images.Media.EXTERNAL_CONTENT_URI'))

console.log('support: 4 pruebas correctas')
