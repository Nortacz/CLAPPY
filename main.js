const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// Fix for Electron windows that show a black screen on some GPU/driver setups.
app.disableHardwareAcceleration();

// Autosave: one backup file per day in Documents\CLAPPY (same format as BACKUP (JSON), loadable in the app).
ipcMain.on('cl-autosave', (_e, json) => {
  try {
    if (typeof json !== 'string' || json.length > 50e6) return;
    const data = JSON.parse(json);
    if (!data || !Array.isArray(data.records) || data.records.length === 0) return;
    const dir = path.join(app.getPath('documents'), 'CLAPPY');
    fs.mkdirSync(dir, { recursive: true });
    const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const file = path.join(dir, `autosave-${day}.json`);
    fs.writeFileSync(file + '.tmp', json);
    fs.renameSync(file + '.tmp', file); // atomic: a crash never leaves a half-written backup
  } catch (err) {
    console.error('Autosave failed:', err);
  }
});

// Bigger window = bigger UI (never smaller than 100 %, designed for 1440x900).
function fitZoom(win) {
  const { width, height } = win.getContentBounds();
  win.webContents.setZoomFactor(Math.min(2.5, Math.max(1, Math.min(width / 1440, height / 900))));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: '#07080a',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.once('ready-to-show', () => win.show());
  win.webContents.on('did-finish-load', () => fitZoom(win));
  win.on('resize', () => fitZoom(win));
  win.webContents.on('did-fail-load', (_event, code, description, url) => {
    console.error('CLAPPY failed to load:', { code, description, url });
    if (!win.isDestroyed()) {
      dialog.showErrorBox(
        'CLAPPY – chyba při spuštění',
        `Aplikaci se nepodařilo načíst.\n\n${description} (kód ${code})\n\nZkontroluj, že složka app je vedle aplikace.`
      );
    }
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('Renderer process exited:', details);
  });

  win.loadFile(path.join(__dirname, 'app', 'clappy.html'));

  if (process.argv.includes('--debug')) {
    win.webContents.openDevTools({ mode: 'detach' });
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
