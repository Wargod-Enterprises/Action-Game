// The only things the editor page can ask the desktop app for: level files and menu commands.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  levelsFolder: () => ipcRenderer.invoke('levels:folder'),
  last: () => ipcRenderer.invoke('levels:last'),
  read: p => ipcRenderer.invoke('levels:read', p),
  open: () => ipcRenderer.invoke('levels:open'),
  save: (p, text) => ipcRenderer.invoke('levels:save', p, text),
  saveAs: (name, text) => ipcRenderer.invoke('levels:saveAs', name, text),
  showFolder: () => ipcRenderer.invoke('levels:showFolder'),
  onMenu: cb => ipcRenderer.on('menu', (e, cmd) => cb(cmd)),
});
