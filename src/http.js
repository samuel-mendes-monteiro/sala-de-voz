'use strict';
// Pequenos auxiliares HTTP.

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

// Os amigos abrem a página no próprio localhost e falam com o servidor do anfitrião,
// então as requisições vêm de outra origem.
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
}

function reply(res, status, text = '') {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

function json(res, data) {
  res.writeHead(200, { 'Content-Type': MIME['.json'] });
  res.end(JSON.stringify(data));
}

function log(msg) {
  const t = new Date().toLocaleTimeString('pt-BR');
  console.log(`[${t}] ${msg}`);
}

module.exports = { MIME, cors, reply, json, log };
