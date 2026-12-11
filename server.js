#!/usr/bin/env node
/*
 * Sala de Voz — servidor local de sinalização + arquivos da página.
 * Não usa nenhuma dependência externa: só o Node.js.
 *
 * Áudio e vídeo NÃO passam por aqui: vão direto entre os computadores (P2P/WebRTC).
 * Este servidor só apresenta as pessoas umas às outras (sinalização).
 *
 * Uso:  node server.js           (porta 3000)
 *       node server.js --open    (abre o navegador sozinho)
 *       PORT=4000 node server.js (outra porta)
 *
 *   src/http.js     auxiliares HTTP (CORS, respostas, log)
 *   src/rooms.js    salas e sinalização
 *   src/static.js   arquivos da página
 *   src/network.js  IPs da máquina e abrir navegador
 */
'use strict';

const http = require('http');
const { cors, reply, json } = require('./src/http');
const { handleEvents, handleSignal } = require('./src/rooms');
const { serveStatic } = require('./src/static');
const { lanAddresses, openBrowser } = require('./src/network');

const PORT = Number(process.env.PORT) || 3000;
const OPEN = process.argv.includes('--open');
const LOCAL_URL = `http://localhost:${PORT}`;

const server = http.createServer((req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return reply(res, 204);

  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return reply(res, 400, 'URL inválida'); }

  if (req.method === 'GET' && url.pathname === '/events') return handleEvents(req, res, url);
  if (req.method === 'POST' && url.pathname === '/signal') return handleSignal(req, res);
  if (req.method === 'GET' && url.pathname === '/info') return json(res, { port: PORT, addresses: lanAddresses() });
  if (req.method === 'GET') return serveStatic(req, res, url);
  reply(res, 405, 'método não permitido');
});

function printBanner() {
  const line = '  ==============================================';
  console.log(`\n${line}\n   SALA DE VOZ rodando!\n${line}`);
  console.log(`   Abra no SEU navegador (Chrome ou Edge):  ${LOCAL_URL}\n`);
  console.log('   Se você é o ANFITRIÃO, passe para os amigos um destes:');
  const addrs = lanAddresses();
  if (!addrs.length) console.log('   (nenhuma rede encontrada)');
  for (const a of addrs) console.log(`     ${(a.address + ':' + PORT).padEnd(22)} ${a.kind} (${a.iface})`);
  console.log('\n   Deixe esta janela aberta. Para encerrar: feche-a ou Ctrl+C.');
  console.log(`${line}\n`);
}

server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  console.log(`\nA porta ${PORT} já está em uso. O programa provavelmente já está aberto.`);
  console.log(`Abra no navegador: ${LOCAL_URL}\n`);
  if (OPEN) openBrowser(LOCAL_URL);
  setTimeout(() => process.exit(1), 500);
});

server.listen(PORT, () => {
  printBanner();
  if (OPEN) openBrowser(LOCAL_URL);
});
