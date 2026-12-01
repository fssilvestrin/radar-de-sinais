const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mini', {
  onData: fn => ipcRenderer.on('mini:data', (e, d) => fn(d)),
  go: fid => ipcRenderer.send('mini:go', fid),
  close: () => ipcRenderer.send('mini:close')
});
