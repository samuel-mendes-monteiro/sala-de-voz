'use strict';
// Salas e sinalização: apresenta as pessoas e repassa mensagens WebRTC.
// Áudio e vídeo NÃO passam por aqui.

const crypto = require('crypto');
const { reply, log } = require('./http');

const MAX_BODY = 512 * 1024;
const PING_MS = 15000;

// sala -> Map(id -> { id, token, name, res })
const rooms = new Map();

function sendEvent(client, event, data) {
  client.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function cleanText(value, max, fallback) {
  const s = String(value || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
  return s || fallback;
}

function others(members, client) {
  return [...members.values()].filter((c) => c !== client);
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
  const client = {
    id: crypto.randomBytes(6).toString('hex'),
    token: crypto.randomBytes(16).toString('hex'),
    name,
    res,
  };

  const peers = [...members.values()].map((c) => ({ id: c.id, name: c.name }));
  members.set(client.id, client);
  sendEvent(client, 'welcome', { id: client.id, token: client.token, room, peers });
  for (const c of others(members, client)) sendEvent(c, 'join', { id: client.id, name });
  log(`+ ${name} entrou na sala "${room}" (${members.size} na sala)`);

  const ping = setInterval(() => res.write(': ping\n\n'), PING_MS);
  req.on('close', () => {
    clearInterval(ping);
    members.delete(client.id);
    if (!members.size) rooms.delete(room);
    for (const c of members.values()) sendEvent(c, 'leave', { id: client.id });
    log(`- ${name} saiu da sala "${room}" (${members.size} na sala)`);
  });
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > limit) { req.destroy(); reject(new Error('corpo grande demais')); }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

// POST /signal {room, from, token, to, data}  -> repassa mensagem WebRTC
async function handleSignal(req, res) {
  let msg;
  try {
    msg = JSON.parse(await readBody(req, MAX_BODY));
  } catch {
    return reply(res, 400, 'pedido inválido');
  }

  const members = rooms.get(String(msg.room || '').toLowerCase());
  const sender = members && members.get(msg.from);
  if (!sender || sender.token !== msg.token) return reply(res, 403, 'não autorizado');

  const payload = { from: sender.id, data: msg.data };
  if (msg.to === '*') {
    for (const c of others(members, sender)) sendEvent(c, 'signal', payload);
  } else {
    const target = members.get(msg.to);
    if (!target) return reply(res, 404, 'pessoa não está na sala');
    sendEvent(target, 'signal', payload);
  }
  reply(res, 204);
}

module.exports = { handleEvents, handleSignal };
