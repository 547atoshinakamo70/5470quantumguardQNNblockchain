const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('HOST', {
  open: (url) => ipcRenderer.invoke('host:open', url),
  onInfo: (cb) => ipcRenderer.on('host:info', (_e, data) => { try { cb && cb(data); } catch(e){ console.error(e);} }),
  update: {
    on: (cb) => ipcRenderer.on('updater', (_e, data) => { try { cb && cb(data); } catch (e) { console.error(e); } }),
    check: () => ipcRenderer.send('updater:check'),
    install: () => ipcRenderer.send('updater:install'),
  },
  studio: {
    pickDir: () => ipcRenderer.invoke('fs:pickDir'),
    readDir: (dir) => ipcRenderer.invoke('fs:readDir', dir),
    openPath: (p) => ipcRenderer.invoke('fs:openPath', p),
  },
  vault: {
    status: () => ipcRenderer.invoke('vault:status'),
    create: (password) => ipcRenderer.invoke('vault:create', password),
    unlock: (password) => ipcRenderer.invoke('vault:unlock', password),
    lock: () => ipcRenderer.invoke('vault:lock'),
    list: () => ipcRenderer.invoke('vault:list'),
    addAccount: (payload) => ipcRenderer.invoke('vault:addAccount', payload),
    export: () => ipcRenderer.invoke('vault:export'),
  },
  dex: {
    getPools: () => ipcRenderer.invoke('dex:getPools'),
    quote: (q) => ipcRenderer.invoke('dex:quote', q),
    addLiquidity: (p) => ipcRenderer.invoke('dex:addLiquidity', p),
    removeLiquidity: (p) => ipcRenderer.invoke('dex:removeLiquidity', p),
  },
  mining: {
    start: (cfg) => ipcRenderer.invoke('mining:start', cfg),
    stop: () => ipcRenderer.invoke('mining:stop'),
    on: (cb) => ipcRenderer.on('mining:event', (_e, d) => { try{cb&&cb(d)}catch(err){console.error(err)} })
  },
  data: {
    subscribe: (cb) => { ipcRenderer.on('data:event', (_e, d) => { try{cb&&cb(d)}catch(err){console.error(err)} }); ipcRenderer.send('data:subscribe'); }
  },
  wallet: {
    generate: () => ipcRenderer.invoke('wallet:generate'),
    save: (data) => ipcRenderer.invoke('wallet:save', data),
  },
  ai: {
    send: (prompt) => ipcRenderer.invoke('ai:send', { prompt }),
  }
});
