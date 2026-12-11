'use strict';
// Cria e inicia o servidor HTTP (sinalização + página). Usado pelo app e pela linha de comando.

const http = require('http');
const { cors, reply, json } = require('./http');
const { handleEvents, handleSignal } = require('./rooms');
const { serveStatic } = require('./static');
const { lanAddresses } = require('./network');

function createServer(port) {
  return http.createServer((req, res) => {
    cors(res);
    if (req.method === 'OPTIONS') return reply(res, 204);

    let url;
    try { url = new URL(req.url, 'http://x'); } catch { return reply(res, 400, 'URL inválida'); }

    if (req.method === 'GET' && url.pathname === '/events') return handleEvents(req, res, url);
    if (req.method === 'POST' && url.pathname === '/signal') return handleSignal(req, res);
    if (req.method === 'GET' && url.pathname === '/info') return json(res, { port, addresses: lanAddresses() });
    if (req.method === 'GET') return serveStatic(req, res, url);
    reply(res, 405, 'método não permitido');
  });
}

/**
 * Inicia o servidor na porta dada.
 * Resolve com o servidor; rejeita com err.code === 'EADDRINUSE' se a porta estiver ocupada.
 */
function startServer(port) {
  return new Promise((resolve, reject) => {
    const server = createServer(port);
    server.once('error', reject);
    server.listen(port, () => {
      server.off('error', reject);
      resolve(server);
    });
  });
}

module.exports = { startServer };
