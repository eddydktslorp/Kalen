const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('kalenDesktop', {
  isDesktop: true,
  platform: process.platform,
  getAutoStart: () => ipcRenderer.invoke('kalen:getAutoStart'),
  setAutoStart: (enable) => ipcRenderer.invoke('kalen:setAutoStart', enable),
  getServerInfo: () => ipcRenderer.invoke('kalen:getServerInfo'),
  notify: (title, body) => ipcRenderer.invoke('kalen:notify', title, body),
  checkForUpdates: () => ipcRenderer.invoke('kalen:checkForUpdates'),
  downloadUpdate: () => ipcRenderer.invoke('kalen:downloadUpdate'),
  installUpdate: () => ipcRenderer.invoke('kalen:installUpdate'),
})
