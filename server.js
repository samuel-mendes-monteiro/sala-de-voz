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
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { exec } = require('child_process');

const PORT = Number(process.env.PORT) || 3000;
const OPEN = process.argv.includes('--open');
const PUBLIC = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// sala -> Map(id -> cliente)
const rooms = new Map();

function lanAddresses() {
  const out = [];
  for (const [iface, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if ((a.family !== 'IPv4' && a.family !== 4) || a.internal) continue;
      const [x, y] = a.address.split('.').map(Number);
      let kind = 'Rede local';
      if (x === 26 || /radmin/i.test(iface)) kind = 'Radmin VPN';
      else if (x === 100 && y >= 64 && y <= 127) kind = 'Tailscale';
      else if (/^zt|zerotier/i.test(iface)) kind = 'ZeroTier';
      else if (x === 169 && y === 254) continue; // endereço automático inútil
      out.push({ address: a.address, iface, kind });
    }
  }
  const order = { 'Radmin VPN': 0, Tailscale: 1, ZeroTier: 2, 'Rede local': 3 };
  return out.sort((a, b) => order[a.kind] - order[b.kind]);
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
}

function sendEvent(client, event, data) {
  client.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function cleanText(value, max, fallback) {
  const s = String(value || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
  return s || fallback;
}

// GET /events?room=X&name=Y  -> fluxo SSE com os avisos da sala
function handleEvents(req, res, url) {
  const room = cleanText(url.searchParams.get('room'), 40, 'geral').toLowerCase();
  const name = cleanText(url.searchParams.get('name'), 32, 'Anônimo');

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 2000\n\n');

  if (!rooms.has(room)) rooms.set(room, new Map());
  const members = rooms.get(room);
  const id = crypto.randomBytes(6).toString('hex');
  const token = crypto.randomBytes(16).toString('hex');
  const client = { id, token, name, res };

  const peers = [...members.values()].map((c) => ({ id: c.id, name: c.name }));
  members.set(id, client);
  sendEvent(client, 'welcome', { id, token, room, peers });
  for (const c of members.values()) if (c !== client) sendEvent(c, 'join', { id, name });
  log(`+ ${name} entrou na sala "${room}" (${members.size} na sala)`);

  const ping = setInterval(() => res.write(': ping\n\n'), 15000);
  req.on('close', () => {
    clearInterval(ping);
    members.delete(id);
    if (!members.size) rooms.delete(room);
    for (const c of members.values()) sendEvent(c, 'leave', { id });
    log(`- ${name} saiu da sala "${room}" (${members.size} na sala)`);
  });
}

// POST /signal {room, from, token, to, data}  -> repassa mensagem WebRTC
function handleSignal(req, res) {
  let body = '';
  let tooBig = false;
  req.setEncoding('utf8');
  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > 512 * 1024) { tooBig = true; req.destroy(); }
  });
  req.on('end', () => {
    if (tooBig) return;
    let msg;
    try { msg = JSON.parse(body); } catch { return reply(res, 400, 'JSON inválido'); }
    const members = rooms.get(String(msg.room || '').toLowerCase());
    const sender = members && members.get(msg.from);
    if (!sender || sender.token !== msg.token) return reply(res, 403, 'não autorizado');

    const payload = { from: sender.id, data: msg.data };
    if (msg.to === '*') {
      for (const c of members.values()) if (c !== sender) sendEvent(c, 'signal', payload);
    } else {
      const target = members.get(msg.to);
      if (!target) return reply(res, 404, 'pessoa não está na sala');
      sendEvent(target, 'signal', payload);
    }
    reply(res, 204);
  });
}

function reply(res, status, text = '') {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';

  // Versão executável: a página vem embutida no próprio programa (ver build.js).
  const embedded = globalThis.__SALA_FILES__;
  if (embedded) {
    const data = embedded[rel];
    if (data === undefined) return reply(res, 404, 'não encontrado');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(rel)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    return res.end(data);
  }

  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return reply(res, 403, 'proibido');
  fs.readFile(file, (err, data) => {
    if (err) return reply(res, 404, 'não encontrado');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return reply(res, 204);
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return reply(res, 400, 'URL inválida'); }

  if (req.method === 'GET' && url.pathname === '/events') return handleEvents(req, res, url);
  if (req.method === 'POST' && url.pathname === '/signal') return handleSignal(req, res);
  if (req.method === 'GET' && url.pathname === '/info') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ port: PORT, addresses: lanAddresses() }));
  }
  if (req.method === 'GET') return serveStatic(req, res, url);
  reply(res, 405, 'método não permitido');
});

function log(msg) {
  const t = new Date().toLocaleTimeString('pt-BR');
  console.log(`[${t}] ${msg}`);
}

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"`
    : process.platform === 'darwin' ? `open "${url}"`
    : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`\nA porta ${PORT} já está em uso. O programa provavelmente já está aberto.`);
    console.log(`Abra no navegador: http://localhost:${PORT}\n`);
    if (OPEN) openBrowser(`http://localhost:${PORT}`);
    setTimeout(() => process.exit(1), 500);
  } else {
    throw err;
  }
});

server.listen(PORT, () => {
  const local = `http://localhost:${PORT}`;
  console.log('');
  console.log('  ==============================================');
  console.log('   SALA DE VOZ rodando!');
  console.log('  ==============================================');
  console.log(`   Abra no SEU navegador (Chrome ou Edge):  ${local}`);
  console.log('');
  console.log('   Se você é o ANFITRIÃO, passe para os amigos um destes:');
  const addrs = lanAddresses();
  if (!addrs.length) console.log('   (nenhuma rede encontrada)');
  for (const a of addrs) console.log(`     ${(a.address + ':' + PORT).padEnd(22)} ${a.kind} (${a.iface})`);
  console.log('');
  console.log('   Deixe esta janela aberta. Para encerrar: feche-a ou Ctrl+C.');
  console.log('  ==============================================\n');
  if (OPEN) openBrowser(local);
});
