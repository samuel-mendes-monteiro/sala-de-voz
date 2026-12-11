'use strict';
/*
 * Sala de Voz — processo principal do app (Electron).
 *
 * 1. Sobe o servidor da sala na porta 3000 (o mesmo do modo navegador).
 * 2. Abre uma janela carregando http://localhost:3000.
 * 3. Atende pedidos de "compartilhar tela" mostrando o nosso seletor (picker.js).
 */
const path = require('path');
const {
  app, BrowserWindow, Menu, session, desktopCapturer, ipcMain, shell, dialog, systemPreferences,
} = require('electron');
const { startServer } = require('../src/server');

const PORT = Number(process.env.PORT) || 3000;
const APP_URL = `http://localhost:${PORT}`;
const IS_MAC = process.platform === 'darwin';
const IS_WIN = process.platform === 'win32';

let win = null;
let pendingPick = null; // { callback, sources }

/* ---------- Servidor ---------- */
async function isOurServerRunning() {
  try {
    const info = await (await fetch(`${APP_URL}/info`)).json();
    return Array.isArray(info.addresses);
  } catch {
    return false;
  }
}

async function ensureServer() {
  try {
    await startServer(PORT);
    return true;
  } catch (err) {
    if (err.code !== 'EADDRINUSE') throw err;
    // Porta ocupada: tudo bem se for outra Sala de Voz (ex.: rodando pelo terminal).
    if (await isOurServerRunning()) return true;
    dialog.showErrorBox('Porta ocupada',
      `A porta ${PORT} está sendo usada por outro programa.\nFeche esse programa e abra a Sala de Voz de novo.`);
    return false;
  }
}

/* ---------- Compartilhar tela ---------- */
// "Entire screen" / "Screen 1" -> "Tela inteira" / "Tela 1".
function screenName(source, all) {
  if (!source.id.startsWith('screen:')) return source.name;
  const screens = all.filter((s) => s.id.startsWith('screen:'));
  return screens.length > 1 ? `Tela ${screens.indexOf(source) + 1}` : 'Tela inteira';
}

function denyPick() {
  if (!pendingPick) return;
  const { callback } = pendingPick;
  pendingPick = null;
  callback({});
}

async function onDisplayMediaRequest(request, callback) {
  if (!win || pendingPick) return callback({});
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 320, height: 180 },
    });
    pendingPick = { callback, sources };
    win.webContents.send('pick-source', {
      audio: IS_WIN, // áudio do sistema (loopback) só existe no Windows
      sources: sources.map((s) => ({
        id: s.id,
        name: screenName(s, sources),
        type: s.id.startsWith('screen:') ? 'screen' : 'window',
        thumb: s.thumbnail.isEmpty() ? '' : s.thumbnail.toDataURL(),
      })),
    });
  } catch (err) {
    console.error('Falha ao listar telas', err);
    pendingPick = null;
    callback({});
  }
}

ipcMain.on('source-picked', (_event, choice) => {
  if (!pendingPick) return;
  const { callback, sources } = pendingPick;
  const source = choice && sources.find((s) => s.id === choice.id);
  if (!source) return denyPick();
  pendingPick = null;
  const streams = { video: source };
  if (IS_WIN && choice.audio) streams.audio = 'loopback';
  callback(streams);
});

/* ---------- Janela ---------- */
function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 720,
    minHeight: 520,
    title: 'Sala de Voz',
    icon: path.join(__dirname, '..', 'public', 'icon.png'),
    backgroundColor: '#1e1f22',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      backgroundThrottling: false, // continua fluido com o app minimizado (ex.: jogando)
    },
  });

  // Links externos abrem no navegador; a janela nunca sai da sala.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(APP_URL)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
  win.webContents.on('render-process-gone', denyPick);
  win.on('closed', () => { denyPick(); win = null; });

  win.loadURL(APP_URL);
}

async function init() {
  if (!IS_MAC) Menu.setApplicationMenu(null);
  if (IS_MAC) await systemPreferences.askForMediaAccess('microphone').catch(() => {});
  if (!(await ensureServer())) return app.quit();

  session.defaultSession.setDisplayMediaRequestHandler(onDisplayMediaRequest);
  createWindow();
}

/* ---------- Ciclo de vida ---------- */
if (!app.requestSingleInstanceLock()) {
  app.quit(); // já tem uma Sala de Voz aberta: ela recebe o foco
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(init);
  app.on('window-all-closed', () => app.quit());
}
