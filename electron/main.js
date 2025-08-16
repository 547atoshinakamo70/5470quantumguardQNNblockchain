const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');
const fs = require('fs');
const crypto = require('crypto');
let Wallet = null; // lazy load

let win = null;
const pendingUpdaterEvents = [];
const SAFE_MODE = process.argv.includes('--safe') || process.env.SAFE_MODE === '1';
const USER_DATA = app.getPath('userData');
const VAULT_FILE = path.join(USER_DATA, 'vault.json');

// --- Simple in-memory state ---
let vaultMem = { unlocked: false, data: null, key: null };

function scryptKey(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 32, { N: 1 << 15, r: 8, p: 1 }, (err, derivedKey) => {
      if (err) reject(err); else resolve(derivedKey);
    });
  });
}

async function encryptVault(obj, password) {
  const salt = crypto.randomBytes(16);
  const key = await scryptKey(password, salt);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(obj), 'utf8');
  const enc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return { salt: salt.toString('hex'), iv: iv.toString('hex'), tag: tag.toString('hex'), enc: enc.toString('hex') };
}

async function decryptVault(payload, password) {
  const salt = Buffer.from(payload.salt, 'hex');
  const iv = Buffer.from(payload.iv, 'hex');
  const tag = Buffer.from(payload.tag, 'hex');
  const key = await scryptKey(password, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const enc = Buffer.from(payload.enc, 'hex');
  const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
  return JSON.parse(dec.toString('utf8'));
}

function blankVault() {
  return { version: 1, createdAt: Date.now(), wallets: [], accounts: [] };
}

function sendUpdater(event, payload = {}) {
  if (win && !win.isDestroyed() && win.webContents) {
    try { win.webContents.send('updater', { event, ...payload }); } catch (e) { console.error('send updater failed', e); }
  } else {
    pendingUpdaterEvents.push({ event, payload });
  }
}

function flushUpdaterQueue() {
  if (!win || win.isDestroyed()) return;
  while (pendingUpdaterEvents.length) {
    const { event, payload } = pendingUpdaterEvents.shift();
    try { win.webContents.send('updater', { event, ...payload }); } catch (e) { console.error('flush updater failed', e); }
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
    flushUpdaterQueue();
    // Enviar info del host al renderer
    try {
  const info = { version: app.getVersion(), safeMode: SAFE_MODE, userData: USER_DATA };
      win.webContents.send('host:info', info);
    } catch {}
    if (app.isPackaged) {
      try {
        autoUpdater.autoDownload = true;
        autoUpdater.autoInstallOnAppQuit = true;
        autoUpdater.checkForUpdates();
      } catch (e) {
        console.error('autoUpdater.checkForUpdates error', e);
      }
    } else {
      // En dev: no hay canal de updates. Notifica "none" para limpiar UI.
      sendUpdater('none', { dev: true });
    }
  });

  win.on('closed', () => { win = null; });

  // If React frontend build exists, load it; otherwise load dapp UI (preferring visual app snapshots)
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
  if (fs.existsSync(frontendDist)) {
    console.info('[Loader] Using React build:', frontendDist);
    win.loadFile(frontendDist).catch((err) => {
      console.error('Failed to load React build', err);
    });
  } else {
    console.info('[Loader] React build not found at', frontendDist);
    const dappDir = path.join(__dirname, '..', 'dapp');
    const visualCandidates = ['visual app5.html','visual app4.html','visual app3.html','visual app2.html','visual app1.html'];
    let entry = path.join(dappDir, 'index.html');
    // Prefer a visual snapshot only if its companion "*_files" folder exists (offline assets present)
    for (const name of visualCandidates) {
      try {
        const htmlPath = path.join(dappDir, name);
        const filesDir = path.join(dappDir, name.replace(/\.html$/, '_files'));
        if (fs.existsSync(htmlPath) && fs.existsSync(filesDir)) { entry = htmlPath; break; }
      } catch {}
    }
    console.info('[Loader] Using entry:', entry);

    // Fallback to index.html if initial load fails (e.g., broken snapshot)
    let attemptedFallback = false;
    const fallbackIndex = path.join(dappDir, 'index.html');
    win.webContents.on('did-fail-load', (_e, errorCode, errorDesc, validatedURL, isMainFrame) => {
      if (isMainFrame && !attemptedFallback) {
        attemptedFallback = true;
        console.warn('[Loader] Primary entry failed, falling back to index.html:', errorDesc || errorCode);
        win.loadFile(fallbackIndex).catch((err) => {
          console.error('Failed to load fallback index.html', err);
        });
      }
    });

    win.loadFile(entry).catch((err) => {
      console.error('Failed to load entry HTML', entry, err);
    });
  }
}

// Asegurar instancia única
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
  app.whenReady().then(createWindow);
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Updater eventos (siempre seguros)
autoUpdater.on('checking-for-update', () => sendUpdater('checking'));
autoUpdater.on('update-available', (info) => sendUpdater('available', { info }));
autoUpdater.on('update-not-available', (info) => sendUpdater('none', { info }));
autoUpdater.on('download-progress', (p) => {
  sendUpdater('progress', {
    percent: p.percent,
    transferred: p.transferred,
    total: p.total,
    bytesPerSecond: p.bytesPerSecond,
  });
});
autoUpdater.on('update-downloaded', () => {
  sendUpdater('downloaded');
  try { autoUpdater.quitAndInstall(false, true); } catch (e) { console.error('quitAndInstall failed', e); }
});
autoUpdater.on('error', (e) => sendUpdater('error', { message: e?.message || String(e) }));

// Puente simple para abrir URLs
ipcMain.handle('host:open', async (_e, target) => {
  if (typeof target === 'string') await shell.openExternal(target);
});

// Studio: seleccionar carpeta y listar contenido de forma segura
ipcMain.handle('fs:pickDir', async () => {
  const res = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  if (res.canceled || !res.filePaths?.length) return null;
  return res.filePaths[0];
});

ipcMain.handle('fs:readDir', async (_e, dirPath) => {
  try {
    const entries = await fs.promises.readdir(dirPath);
    const detailed = await Promise.all(entries.map(async (name) => {
      const full = path.join(dirPath, name);
      const st = await fs.promises.lstat(full);
      return { name, path: full, isDir: st.isDirectory(), size: st.size };
    }));
    return detailed;
  } catch (e) {
    return { error: e?.message || String(e) };
  }
});

ipcMain.handle('fs:openPath', async (_e, targetPath) => {
  if (typeof targetPath !== 'string') return false;
  try { await shell.openPath(targetPath); return true; } catch { return false; }
});

// Chat AI: simulación de 32 redes neuronales
ipcMain.handle('ai:send', async (_e, payload) => {
  const { prompt } = payload || {};
  if (!prompt || typeof prompt !== 'string') return { error: 'prompt inválido' };
  // Simular 32 respuestas y agregarlas
  const nets = Array.from({ length: 32 }, (_, i) => `net-${(i+1).toString().padStart(2,'0')}`);
  const responses = nets.map((id) => ({ id, text: `[${id}] ${prompt.slice(0,64)} … ✓` }));
  return { combined: `Sugerencia combinada para: "${prompt}"`, parts: responses };
});

// Control de errores globales para no tumbar el proceso
process.on('uncaughtException', (err) => console.error('uncaughtException', err));
process.on('unhandledRejection', (err) => console.error('unhandledRejection', err));

// Comandos del renderer
ipcMain.on('updater:check', () => {
  if (app.isPackaged) {
    try { autoUpdater.checkForUpdates(); } catch (e) { console.error('checkForUpdates ipc error', e); }
  } else {
    sendUpdater('none', { dev: true });
  }
});
ipcMain.on('updater:install', () => {
  try { autoUpdater.quitAndInstall(false, true); } catch (e) { console.error('quitAndInstall ipc error', e); }
});

// Wallet: generación y guardado
ipcMain.handle('wallet:generate', async () => {
  try {
    if (!Wallet) {
      try { ({ Wallet } = require('ethers')); } catch {}
    }
    if (Wallet) {
      const w = Wallet.createRandom();
      return { address: w.address, privateKey: w.privateKey, mnemonic: w.mnemonic?.phrase || null };
    }
    // Fallback: solo PK aleatoria si ethers no está disponible
    const crypto = require('crypto');
    const pk = '0x' + crypto.randomBytes(32).toString('hex');
    return { address: null, privateKey: pk, mnemonic: null, note: 'Instala ethers para derivar address y mnemonic' };
  } catch (e) {
    return { error: e?.message || String(e) };
  }
});

ipcMain.handle('wallet:save', async (_e, data) => {
  try {
    const res = await dialog.showSaveDialog({
      title: 'Guardar clave',
      defaultPath: path.join(app.getPath('documents'), 'quantumguard-wallet.json'),
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) return { canceled: true };
    await fs.promises.writeFile(res.filePath, JSON.stringify(data, null, 2), 'utf8');
    return { saved: true, path: res.filePath };
  } catch (e) {
    return { error: e?.message || String(e) };
  }
});

// --- Vault IPC ---
ipcMain.handle('vault:status', async () => ({ unlocked: vaultMem.unlocked, walletCount: vaultMem.data?.wallets?.length || 0 }));
ipcMain.handle('vault:create', async (_e, password) => {
  try {
    const v = blankVault();
    const enc = await encryptVault(v, password);
    await fs.promises.writeFile(VAULT_FILE, JSON.stringify(enc, null, 2), 'utf8');
    vaultMem = { unlocked: true, data: v, key: password };
    return { ok: true };
  } catch (e) { return { error: e?.message || String(e) }; }
});
ipcMain.handle('vault:unlock', async (_e, password) => {
  try {
    const raw = JSON.parse(await fs.promises.readFile(VAULT_FILE, 'utf8'));
    const v = await decryptVault(raw, password);
    vaultMem = { unlocked: true, data: v, key: password };
    return { ok: true, wallets: v.wallets?.map(w=>({ id:w.id, label:w.label, chain:w.chain, address:w.address })) };
  } catch (e) { return { error: e?.message || String(e) }; }
});
ipcMain.handle('vault:lock', async () => { vaultMem = { unlocked:false, data:null, key:null }; return { ok:true }; });
ipcMain.handle('vault:list', async () => {
  if (!vaultMem.unlocked) return { error: 'locked' };
  return { wallets: vaultMem.data.wallets?.map(w=>({ id:w.id, label:w.label, chain:w.chain, address:w.address })) };
});
ipcMain.handle('vault:addAccount', async (_e, payload) => {
  if (!vaultMem.unlocked) return { error: 'locked' };
  try {
    const { label, chain='evm', privKey, mnemonic, index=0 } = payload||{};
    if (!Wallet) { try { ({ Wallet } = require('ethers')); } catch {} }
    let w = null;
    if (Wallet && (mnemonic || privKey)) {
      if (mnemonic) {
        const { ethers } = require('ethers');
        const hd = ethers.utils.HDNode.fromMnemonic(mnemonic);
        const pathStr = `m/44'/60'/0'/0/${index}`;
        const child = hd.derivePath(pathStr);
        w = new Wallet(child.privateKey);
      } else {
        w = new Wallet(privKey);
      }
    } else if (Wallet) {
      w = Wallet.createRandom();
    } else {
      const pk = '0x' + crypto.randomBytes(32).toString('hex');
      w = { address: null, privateKey: pk };
    }
    const rec = { id: crypto.randomUUID(), label: label||`Cuenta ${index}`, chain, address: w.address||null, privateKey: w.privateKey };
    vaultMem.data.wallets.push(rec);
    if (vaultMem.key) {
      const enc = await encryptVault(vaultMem.data, vaultMem.key);
      await fs.promises.writeFile(VAULT_FILE, JSON.stringify(enc, null, 2), 'utf8');
    }
    return { ok:true, account: { id:rec.id, label:rec.label, chain:rec.chain, address:rec.address } };
  } catch (e) { return { error: e?.message || String(e) } }
});
ipcMain.handle('vault:export', async () => {
  if (!vaultMem.unlocked) return { error: 'locked' };
  try {
    const res = await dialog.showSaveDialog({ title:'Export Vault (encrypted)', defaultPath: path.join(USER_DATA,'quantumguard-vault.json') });
    if (res.canceled || !res.filePath) return { canceled: true };
    const enc = await encryptVault(vaultMem.data, vaultMem.key || '');
    await fs.promises.writeFile(res.filePath, JSON.stringify(enc, null, 2), 'utf8');
    return { saved:true, path: res.filePath };
  } catch (e) { return { error: e?.message || String(e) }; }
});

// --- Real-time data bus (mock provider) ---
function startDataBus() {
  setInterval(() => {
    try { win && win.webContents.send('data:event', { type:'block', chain: '5470', height: Math.floor(Date.now()/1000), ts: Date.now() }); } catch {}
  }, 1500);
  setInterval(() => {
    try { win && win.webContents.send('data:event', { type:'price', token:'QG', usd: (100 + Math.sin(Date.now()/10000)*3).toFixed(2), ts: Date.now() }); } catch {}
  }, 2000);
}
ipcMain.on('data:subscribe', ()=>{});

// --- DEX stubs ---
ipcMain.handle('dex:getPools', async ()=> ({ pools:[{ id:'QG-ETH', tvl:123456, fee:0.3 },{ id:'QG-USDC', tvl:98765, fee:0.05 }] }));
ipcMain.handle('dex:quote', async (_e, {from, to, amount})=> ({ route:[from,'QG',to], amountIn:amount, amountOut:(amount*0.99).toFixed(6) }));
ipcMain.handle('dex:addLiquidity', async ()=> ({ ok:true }));
ipcMain.handle('dex:removeLiquidity', async ()=> ({ ok:true }));

// --- Mining 5470 stubs ---
let miningTimer = null; let miningState = { running:false, hashrate:0 };
ipcMain.handle('mining:start', async (_e, cfg)=>{ if (miningState.running) return { ok:true }; miningState.running=true; miningState.hashrate=0; miningTimer = setInterval(()=>{ miningState.hashrate += Math.random()*0.7; try{win&&win.webContents.send('mining:event',{type:'stat', ...miningState})}catch{} },1000); return { ok:true } });
ipcMain.handle('mining:stop', async ()=>{ miningState.running=false; clearInterval(miningTimer); miningTimer=null; try{win&&win.webContents.send('mining:event',{type:'stopped'})}catch{}; return { ok:true } });
