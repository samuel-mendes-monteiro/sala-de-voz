#!/usr/bin/env node
/*
 * Sala de Voz — modo navegador (sem o app), útil para desenvolvimento.
 * Sobe o servidor e abre a página no navegador padrão.
 *
 * Uso:  node server.js           (porta 3000)
 *       node server.js --open    (abre o navegador sozinho)
 *       PORT=4000 node server.js (outra porta)
 *
 *   src/server.js   cria o servidor HTTP
 *   src/rooms.js    salas e sinalização
 *   src/static.js   arquivos da página
 *   src/network.js  IPs da máquina e abrir navegador
 *   src/http.js     auxiliares HTTP (CORS, respostas, log)
 */
'use strict';

const { startServer } = require('./src/server');
const { lanAddresses, openBrowser } = require('./src/network');

const PORT = Number(process.env.PORT) || 3000;
const OPEN = process.argv.includes('--open');
const LOCAL_URL = `http://localhost:${PORT}`;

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

startServer(PORT).then(() => {
  printBanner();
  if (OPEN) openBrowser(LOCAL_URL);
}).catch((err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  console.log(`\nA porta ${PORT} já está em uso. O programa provavelmente já está aberto.`);
  console.log(`Abra no navegador: ${LOCAL_URL}\n`);
  if (OPEN) openBrowser(LOCAL_URL);
  process.exitCode = 1;
});
