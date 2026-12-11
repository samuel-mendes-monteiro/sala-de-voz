'use strict';
/*
 * Gera build/icon.png (1024x1024) e public/icon.png (256x256) a partir de build/icon.svg.
 * Uso: npm run icon
 */
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');

app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.disableHardwareAcceleration();

const svg = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8');
const html = `<html><body style="margin:0;background:transparent">${svg}</body></html>`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1024, height: 1024, show: false, frame: false, transparent: true,
    webPreferences: { offscreen: true },
  });
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 300));
  const image = await win.webContents.capturePage({ x: 0, y: 0, width: 1024, height: 1024 });
  fs.writeFileSync(path.join(__dirname, 'icon.png'), image.toPNG());
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'icon.png'), image.resize({ width: 256, height: 256, quality: 'best' }).toPNG());
  console.log('Ícones gerados:', image.getSize());
  app.quit();
});
