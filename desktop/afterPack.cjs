const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync } = require('child_process')

function findRcedit() {
  const root = path.join(process.env.LOCALAPPDATA || os.homedir(), 'electron-builder', 'Cache', 'winCodeSign')
  const pending = [root]
  while (pending.length) {
    const current = pending.pop()
    let entries = []
    try { entries = fs.readdirSync(current, { withFileTypes: true }) } catch { continue }
    for (const entry of entries) {
      const full = path.join(current, entry.name)
      if (entry.isDirectory()) pending.push(full)
      else if (entry.name === 'rcedit-x64.exe') return full
    }
  }
  return ''
}

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return
  const appDir = context.appOutDir
  const launcher = path.join(appDir, 'Kalen.exe')
  const core = path.join(appDir, 'KalenRuntime.exe')
  if (!fs.existsSync(launcher)) return
  if (fs.existsSync(core)) fs.rmSync(core, { force: true })
  fs.renameSync(launcher, core)
  const rcedit = findRcedit()
  if (rcedit) {
    execFileSync(rcedit, [core, '--set-icon', path.join(__dirname, 'icon.ico')], { stdio: 'inherit' })
  }
  const wrapper = path.join(__dirname, 'launcher', 'Kalen.exe')
  fs.copyFileSync(wrapper, launcher)
  fs.copyFileSync(wrapper, path.join(appDir, 'KalenCore.exe'))
}
