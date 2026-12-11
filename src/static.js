'use strict';
// Serve os arquivos da página (public/).

const fs = require('fs');
const path = require('path');
const { MIME, reply } = require('./http');

const PUBLIC = path.join(__dirname, '..', 'public');

function send(res, rel, data) {
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(rel)] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  res.end(data);
}

function serveStatic(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { return reply(res, 400, 'URL inválida'); }
  if (rel === '/') rel = '/index.html';

  // Versão executável: a página vem embutida no próprio programa (ver build.js).
  const embedded = globalThis.__SALA_FILES__;
  if (embedded) {
    const data = embedded[rel];
    if (data === undefined) return reply(res, 404, 'não encontrado');
    return send(res, rel, data);
  }

  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return reply(res, 403, 'proibido');
  fs.readFile(file, (err, data) => {
    if (err) return reply(res, 404, 'não encontrado');
    send(res, rel, data);
  });
}

module.exports = { serveStatic };
