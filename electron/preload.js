'use strict';
// Ponte segura entre a página e o app. A página só vê window.desktop.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  platform: process.platform,
  // O app pede para a página mostrar o seletor de tela.
  onPickSource: (cb) => ipcRenderer.on('pick-source', (_event, data) => cb(data)),
  // A página devolve a escolha: { id, audio } ou null (cancelou).
  pickSource: (choice) => ipcRenderer.send('source-picked', choice),
});
