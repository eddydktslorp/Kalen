const fs = require('fs')
const path = require('path')

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return
  const appDir = context.appOutDir
  const launcher = path.join(appDir, 'Kalen.exe')
  const core = path.join(appDir, 'KalenRuntime.exe')
  if (!fs.existsSync(launcher)) return
  if (fs.existsSync(core)) fs.rmSync(core, { force: true })
  fs.renameSync(launcher, core)
  const wrapper = path.join(__dirname, 'launcher', 'Kalen.exe')
  fs.copyFileSync(wrapper, launcher)
  fs.copyFileSync(wrapper, path.join(appDir, 'KalenCore.exe'))
}
