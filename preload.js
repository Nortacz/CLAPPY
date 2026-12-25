const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clNative', {
  autosave: (json) => ipcRenderer.send('cl-autosave', String(json))
});
