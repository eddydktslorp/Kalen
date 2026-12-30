process.env.ELECTRON_DISABLE_SANDBOX = '1'
const { app, BrowserWindow, shell, dialog, ipcMain, Tray, Menu, Notification } = require('electron')
const { fork } = require('child_process')
const { autoUpdater } = require('electron-updater')
const path = require('path')
const fs = require('fs')
const net = require('net')
const os = require('os')

app.commandLine.appendSwitch('no-sandbox')
app.disableHardwareAcceleration()
if (app.isPackaged) {
  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR
  const baseDir = portableDir || path.dirname(process.execPath)
  app.setPath('userData', path.join(baseDir, 'KalenData'))
}

let serverProc = null
let mainWindow = null
let tray = null
let isQuitting = false
let autoStartEnabled = false
let serverPort = Number(process.env.KALEN_PORT) || 3100
let serverUrl = ''
let settingsFile = ''
let logFile = ''
let updateReady = false

autoUpdater.autoDownload = false
autoUpdater.autoInstallOnAppQuit = true

function isNewerVersion(candidate, current) {
  const parts = value => String(value || '').replace(/^v/, '').split(/[.-]/).slice(0, 3).map(part => Number(part) || 0)
  const a = parts(candidate)
  const b = parts(current)
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i]
  }
  return false
}

function readSettings() {
  try { return JSON.parse(fs.readFileSync(settingsFile, 'utf8')) } catch { return {} }
}

function saveSettings(patch) {
  try {
    const current = readSettings()
    fs.writeFileSync(settingsFile, JSON.stringify({ ...current, ...patch }, null, 2))
  } catch { /* noop */ }
}

function logError(context, error) {
  try {
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${context}: ${error && error.stack || error}\n`)
  } catch { /* noop */ }
}

function isPortFree(port) {
  return new Promise(resolve => {
    const srv = net.createServer()
    srv.once('error', () => resolve(false))
    srv.once('listening', () => srv.close(() => resolve(true)))
    srv.listen(port, '0.0.0.0')
  })
}

async function pickPort() {
  let p = serverPort
  for (let i = 0; i < 20; i++) {
    if (await isPortFree(p)) return p
    p++
  }
  return serverPort
}

function resolveBackendDir() {
  const prod = path.join(process.resourcesPath, 'backend')
  if (fs.existsSync(path.join(prod, 'server.js'))) return prod
  return path.join(__dirname, '..', 'backend')
}

function startServer(port) {
  const backendDir = resolveBackendDir()
  const serverJs = path.join(backendDir, 'server.js')
  const frontendDist = path.join(process.resourcesPath, 'frontend-dist')
  const dataDir = path.join(app.getPath('userData'), 'data')
  try {
    serverProc = fork(serverJs, [], {
      cwd: backendDir,
      env: {
        ...process.env,
        PORT: String(port),
        ELECTRON_RUN_AS_NODE: '1',
        KALEN_DATA_DIR: dataDir,
        KALEN_FRONTEND_DIST: fs.existsSync(frontendDist) ? frontendDist : '',
      },
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    })
    serverProc.stdout?.on('data', d => process.stdout.write('[backend] ' + d))
    serverProc.stderr?.on('data', d => process.stderr.write('[backend] ' + d))
    serverProc.on('exit', code => {
      if (!isQuitting && code !== 0) logError('backend', `process exited with code ${code}`)
    })
    serverProc.on('error', error => logError('backend spawn', error))
    return true
  } catch (error) {
    logError('backend spawn', error)
    return false
  }
}

async function waitForServer(url) {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`${url}/api/ping`)
      if (res.ok) return true
    } catch { /* noop */ }
    await new Promise(r => setTimeout(r, 250))
  }
  return false
}

function showWindow() {
  if (!mainWindow) return
  mainWindow.setSkipTaskbar(false)
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function hideWindow() {
  if (!mainWindow) return
  mainWindow.hide()
  mainWindow.setSkipTaskbar(true)
}

function iconPath() {
  const packaged = path.join(process.resourcesPath, 'icon.ico')
  return fs.existsSync(packaged) ? packaged : path.join(__dirname, 'icon.ico')
}

function createTray() {
  if (tray) return
  try {
    const icon = require('electron').nativeImage.createFromPath(iconPath())
    tray = new Tray(icon)
    tray.setToolTip('Kalen')
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Abrir Kalen', click: showWindow },
      { type: 'separator' },
      { label: 'Salir', click: () => { isQuitting = true; app.quit() } },
    ]))
    tray.on('click', showWindow)
    tray.on('double-click', showWindow)
  } catch (error) {
    logError('tray', error)
  }
}

function destroyTray() {
  if (!tray) return
  tray.destroy()
  tray = null
}

function createWindow(url, startHidden) {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 380,
    minHeight: 560,
    show: false,
    backgroundColor: '#0a0a0a',
    title: 'Kalen',
    icon: iconPath(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.loadURL(url).catch(error => logError('loadURL', error))
  if (startHidden) mainWindow.setSkipTaskbar(true)
  else mainWindow.once('ready-to-show', showWindow)

  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    if (!target.startsWith(url)) { shell.openExternal(target); return { action: 'deny' } }
    return { action: 'allow' }
  })

  mainWindow.on('close', event => {
    if (!isQuitting && autoStartEnabled) {
      event.preventDefault()
      hideWindow()
    }
  })
  mainWindow.on('closed', () => { mainWindow = null })
}

function killServer() {
  if (!serverProc) return
  try { serverProc.kill() } catch { /* noop */ }
  serverProc = null
}

function launchPath() {
  if (process.env.PORTABLE_EXECUTABLE_FILE) return process.env.PORTABLE_EXECUTABLE_FILE
  if (app.isPackaged) {
    const wrapper = path.join(path.dirname(process.execPath), 'Kalen.exe')
    if (fs.existsSync(wrapper)) return wrapper
  }
  return process.execPath
}

function applyLoginItem(enabled) {
  if (!app.isPackaged) return
  try {
    app.setLoginItemSettings({ openAtLogin: !!enabled, path: launchPath(), args: ['--hidden'] })
  } catch (error) {
    logError('auto-start', error)
  }
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) app.exit(0)

app.whenReady().then(async () => {
  settingsFile = path.join(app.getPath('userData'), 'settings.json')
  logFile = path.join(app.getPath('userData'), 'kalen-error.log')
  autoStartEnabled = !!readSettings().autoStart
  applyLoginItem(autoStartEnabled)

  try {
    serverPort = await pickPort()
    serverUrl = `http://localhost:${serverPort}`
    const started = startServer(serverPort)
    const ok = started && await waitForServer(serverUrl)
    if (!ok) {
      logError('startup', `backend did not respond on ${serverUrl}`)
      dialog.showErrorBox('Kalen', 'No se pudo iniciar el servidor local. Revisa el archivo kalen-error.log en los datos de la app.')
      isQuitting = true
      app.quit()
      return
    }
    if (autoStartEnabled) createTray()
    createWindow(serverUrl, autoStartEnabled && process.argv.includes('--hidden'))
  } catch (error) {
    logError('startup', error)
    dialog.showErrorBox('Kalen', 'Kalen no pudo iniciar. Revisa kalen-error.log en los datos de la app.')
    isQuitting = true
    app.quit()
  }

  app.on('activate', () => {
    if (!mainWindow) createWindow(serverUrl, false)
    else showWindow()
  })
})

app.on('second-instance', () => showWindow())

app.on('window-all-closed', () => {
  if (autoStartEnabled && !isQuitting) return
  isQuitting = true
  killServer()
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => { isQuitting = true; killServer() })
process.on('exit', killServer)
process.on('uncaughtException', error => { logError('uncaught', error); dialog.showErrorBox('Kalen', String(error && error.message || error)) })
process.on('unhandledRejection', error => logError('unhandledRejection', error))

ipcMain.handle('kalen:getServerInfo', () => {
  let lanUrl = ''
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses || []) {
      if (address.family === 'IPv4' && !address.internal) {
        lanUrl = `http://${address.address}:${serverPort}`
        break
      }
    }
    if (lanUrl) break
  }
  return { port: serverPort, url: serverUrl, role: 'server', lanUrl }
})

ipcMain.handle('kalen:getAutoStart', () => autoStartEnabled)

ipcMain.handle('kalen:setAutoStart', (_event, enable) => {
  autoStartEnabled = !!enable
  saveSettings({ autoStart: autoStartEnabled })
  applyLoginItem(autoStartEnabled)
  if (autoStartEnabled) createTray()
  else {
    destroyTray()
    if (mainWindow && !mainWindow.isVisible()) showWindow()
  }
  return autoStartEnabled
})

ipcMain.handle('kalen:notify', (_event, title, body) => {
  try {
    if (Notification.isSupported()) {
      new Notification({ title: String(title || 'Kalen'), body: String(body || ''), icon: iconPath() }).show()
      return true
    }
  } catch (error) { logError('notification', error) }
  return false
})

ipcMain.handle('kalen:checkForUpdates', async () => {
  if (!app.isPackaged) return { state: 'unavailable', version: app.getVersion(), message: 'La búsqueda de actualizaciones está disponible en la app empaquetada.' }
  try {
    const result = await autoUpdater.checkForUpdates()
    const remote = result && result.updateInfo && result.updateInfo.version
    if (remote && isNewerVersion(remote, app.getVersion())) {
      updateReady = false
      return { state: 'available', version: remote, currentVersion: app.getVersion() }
    }
    return { state: 'current', version: app.getVersion() }
  } catch (error) {
    logError('updater-check', error)
    return { state: 'error', message: 'No se pudo consultar GitHub Releases. Comprueba la conexión e inténtalo de nuevo.' }
  }
})

ipcMain.handle('kalen:downloadUpdate', async () => {
  try {
    await autoUpdater.downloadUpdate()
    updateReady = true
    return { state: 'downloaded' }
  } catch (error) {
    logError('updater-download', error)
    return { state: 'error', message: 'No se pudo descargar la actualización. Inténtalo de nuevo.' }
  }
})

ipcMain.handle('kalen:installUpdate', () => {
  if (!updateReady) return { state: 'error', message: 'Primero descarga la actualización disponible.' }
  setImmediate(() => autoUpdater.quitAndInstall(false, true))
  return { state: 'installing' }
})
