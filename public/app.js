/*
 * Sala de Voz — cliente WebRTC (malha P2P: cada pessoa conecta direto com cada outra).
 * O servidor só repassa as mensagens de "apresentação" (sinalização).
 */
'use strict';

// Rede local / Tailscale / ZeroTier não precisam de STUN.
// Se um dia quiser tentar pela internet aberta, troque por:
//   [{ urls: 'stun:stun.l.google.com:19302' }]
const ICE_SERVERS = [];

const $ = (s) => document.querySelector(s);

const S = {
  base: '', id: null, token: null, room: '', name: '',
  es: null, welcomed: false, failTimer: null,
  peers: new Map(),          // id -> peer
  local: null,               // stream do microfone
  screen: null,              // stream da tela
  muted: false, deafened: false, mutedBeforeDeafen: false,
  audioCtx: null, meters: new Map(), meterTimer: null, speaking: new Set(),
  sendChain: Promise.resolve(),
};

/* ---------------- Ícones ---------------- */
const svg = (inner) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${inner}</svg>`;
const SLASH = '<path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>';
const P = {
  mic: '<path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/>',
  head: '<path d="M12 3a9 9 0 0 0-9 9v7a2 2 0 0 0 2 2h2v-8H5v-1a7 7 0 0 1 14 0v1h-2v8h2a2 2 0 0 0 2-2v-7a9 9 0 0 0-9-9z"/>',
  screen: '<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6v2h3v2H7v-2h3v-2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v10h16V6H4z"/>',
  leave: '<path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85a1 1 0 0 1-1.41-.01L.29 13.08a1 1 0 0 1 0-1.41C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67a1 1 0 0 1 0 1.41l-2.48 2.48a1 1 0 0 1-1.41.01c-.79-.73-1.68-1.36-2.66-1.85a1 1 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/>',
  full: '<path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z"/>',
  focus: '<path d="M3 5h18v14H3V5zm2 2v10h14V7H5z"/>',
};
const ICON = {
  mic: svg(P.mic), micOff: svg(P.mic + SLASH),
  head: svg(P.head), headOff: svg(P.head + SLASH),
  screen: svg(P.screen), leave: svg(P.leave), full: svg(P.full), focus: svg(P.focus),
};

/* ---------------- Utilidades ---------------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initial = (name) => (String(name).trim()[0] || '?').toUpperCase();
function color(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const palette = ['#5865f2', '#3ba55c', '#faa61a', '#ed4245', '#eb459e', '#9b59b6', '#1abc9c', '#e67e22'];
  return palette[h % palette.length];
}
function normalizeServer(raw) {
  raw = raw.trim();
  if (!raw) return '';
  if (!/^https?:\/\//i.test(raw)) raw = 'http://' + raw;
  const u = new URL(raw);
  if (!u.port && u.protocol === 'http:') u.port = '3000';
  return u.origin;
}
function setStatus(text) {
  const el = $('#status');
  el.textContent = text || '';
  el.hidden = !text;
}
function showJoinError(text) {
  const el = $('#join-error');
  el.textContent = text;
  el.hidden = !text;
  $('#join-btn').disabled = false;
  $('#join-btn').textContent = 'Entrar na sala';
}

/* ---------------- Sinalização ---------------- */
// Mensagens vão em fila (ordem garantida: oferta chega antes dos candidatos ICE).
function signal(to, data) {
  const body = JSON.stringify({ room: S.room, from: S.id, token: S.token, to, data });
  const base = S.base;
  S.sendChain = S.sendChain
    .then(() => fetch(`${base}/signal`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body }))
    .catch((e) => console.warn('Falha ao enviar sinal', e));
}
const stateMsg = () => ({
  state: { name: S.name, muted: S.muted || !hasMic(), deafened: S.deafened, sharing: !!S.screen, mic: S.local ? S.local.id : null },
});
const broadcastState = () => S.id && signal('*', stateMsg());
const hasMic = () => !!(S.local && S.local.getAudioTracks().length);

function connect() {
  const url = `${S.base}/events?room=${encodeURIComponent(S.room)}&name=${encodeURIComponent(S.name)}`;
  const es = new EventSource(url);
  S.es = es;
  S.welcomed = false;
  S.failTimer = setTimeout(() => {
    if (S.welcomed) return;
    const where = S.base || location.origin;
    cleanup();
    showJoinError(`Não consegui falar com o anfitrião em ${where}. Confira o endereço, se o programa está aberto no PC dele e se vocês estão na mesma rede/VPN.`);
  }, 8000);

  const on = (ev, fn) => es.addEventListener(ev, (e) => { try { fn(JSON.parse(e.data)); } catch (err) { console.error(err); } });
  on('welcome', onWelcome);
  on('join', (d) => { createPeer(d.id, d.name); render(); });
  on('leave', (d) => removePeer(d.id));
  on('signal', (d) => onSignal(d.from, d.data));
  es.onerror = () => { if (S.welcomed) setStatus('Conexão com o anfitrião caiu. Tentando de novo…'); };
}

function onWelcome(d) {
  clearTimeout(S.failTimer);
  const first = !S.welcomed;
  S.welcomed = true;
  // Reconexão: o servidor nos deu um id novo, então refazemos tudo.
  for (const id of [...S.peers.keys()]) removePeer(id);
  S.id = d.id;
  S.token = d.token;
  setStatus(hasMic() ? '' : 'Sem microfone: você só vai ouvir.');
  if (first) showApp();
  for (const p of d.peers) createPeer(p.id, p.name);
  render();
}

/* ---------------- WebRTC (negociação "perfeita") ---------------- */
function createPeer(id, name) {
  if (S.peers.has(id)) return S.peers.get(id);
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
  const peer = {
    id, name, pc,
    polite: S.id < id, makingOffer: false, ignoreOffer: false,
    queue: Promise.resolve(),
    streams: new Map(), screenSenders: [],
    muted: false, deafened: false, sharing: false, mic: null,
    volume: Number(localStorage.getItem('vol:' + name) || 1),
  };
  S.peers.set(id, peer);

  if (S.local) for (const t of S.local.getTracks()) pc.addTrack(t, S.local);
  if (S.screen) for (const t of S.screen.getTracks()) peer.screenSenders.push(pc.addTrack(t, S.screen));

  pc.onicecandidate = ({ candidate }) => { if (candidate) signal(id, { candidate }); };
  pc.onnegotiationneeded = async () => {
    try {
      peer.makingOffer = true;
      await pc.setLocalDescription();
      signal(id, { description: pc.localDescription });
    } catch (e) {
      console.warn('negociação', e);
    } finally {
      peer.makingOffer = false;
    }
  };
  pc.ontrack = ({ track, streams }) => onRemoteTrack(peer, track, streams[0]);
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') pc.restartIce();
    render();
  };

  signal(id, stateMsg());
  return peer;
}

function onSignal(from, data) {
  if (!data) return;
  const peer = S.peers.get(from) || createPeer(from, (data.state && data.state.name) || '…');
  peer.queue = peer.queue.then(() => processSignal(peer, data)).catch((e) => console.warn('sinal', e));
}

async function processSignal(peer, data) {
  const pc = peer.pc;
  if (pc.signalingState === 'closed') return;
  if (data.state) applyState(peer, data.state);

  if (data.description) {
    const desc = data.description;
    const collision = desc.type === 'offer' && (peer.makingOffer || pc.signalingState !== 'stable');
    peer.ignoreOffer = !peer.polite && collision;
    if (peer.ignoreOffer) return;
    await pc.setRemoteDescription(desc);
    if (desc.type === 'offer') {
      await pc.setLocalDescription();
      signal(peer.id, { description: pc.localDescription });
    }
  }

  if (data.candidate) {
    try { await pc.addIceCandidate(data.candidate); } catch (e) { if (!peer.ignoreOffer) console.warn('ICE', e); }
  }
}

function applyState(peer, st) {
  if (st.name) peer.name = st.name;
  peer.muted = !!st.muted;
  peer.deafened = !!st.deafened;
  peer.mic = st.mic || null;
  const wasSharing = peer.sharing;
  peer.sharing = !!st.sharing;
  if (wasSharing && !peer.sharing) {
    // Parou de compartilhar: remove tudo que não é o microfone.
    for (const [sid, e] of peer.streams) {
      if (sid === peer.mic) continue;
      dropEntry(e);
      peer.streams.delete(sid);
    }
  }
  for (const sid of peer.streams.keys()) refreshStream(peer, sid);
  render();
}

/* ---------------- Mídia recebida ---------------- */
function onRemoteTrack(peer, track, stream) {
  if (!stream) stream = new MediaStream([track]);
  if (!peer.streams.has(stream.id)) {
    peer.streams.set(stream.id, { stream, audio: null, tile: null });
    stream.addEventListener('removetrack', () => refreshStream(peer, stream.id));
  }
  track.addEventListener('ended', () => refreshStream(peer, stream.id));
  refreshStream(peer, stream.id);
}

function refreshStream(peer, sid) {
  const e = peer.streams.get(sid);
  if (!e) return;
  const live = (t) => t.readyState === 'live';
  const hasAudio = e.stream.getAudioTracks().some(live);
  const hasVideo = e.stream.getVideoTracks().some(live);

  if (hasAudio && !e.audio) {
    const a = new Audio();
    a.autoplay = true;
    a.srcObject = e.stream;
    a.volume = peer.volume;
    a.muted = S.deafened;
    $('#audio-sink').append(a);
    a.play().catch(() => {});
    e.audio = a;
  } else if (!hasAudio && e.audio) {
    e.audio.srcObject = null;
    e.audio.remove();
    e.audio = null;
  }

  if (hasVideo && !e.tile) e.tile = addScreenTile(peer.name, e.stream, peer.id);
  else if (!hasVideo && e.tile) { e.tile.remove(); e.tile = null; }

  if (sid === peer.mic && hasAudio) addMeter(peer.id, e.stream);
  if (!hasAudio && !hasVideo) peer.streams.delete(sid);
  updateStageMode();
}

function dropEntry(e) {
  if (e.audio) { e.audio.srcObject = null; e.audio.remove(); }
  if (e.tile) e.tile.remove();
}

function removePeer(id) {
  const peer = S.peers.get(id);
  if (!peer) return;
  try { peer.pc.close(); } catch {}
  for (const e of peer.streams.values()) dropEntry(e);
  removeMeter(id);
  S.peers.delete(id);
  S.speaking.delete(id);
  updateStageMode();
  render();
}

/* ---------------- Telas na grade ---------------- */
function addScreenTile(name, stream, ownerId) {
  const tile = document.createElement('div');
  tile.className = 'screen-tile';
  tile.dataset.owner = ownerId;
  const v = document.createElement('video');
  v.autoplay = true;
  v.playsInline = true;
  v.muted = true; // o som da tela toca pelo elemento de áudio
  v.srcObject = stream;
  tile.innerHTML = `<div class="tile-label">${ownerId === 'me' ? 'Sua tela' : 'Tela de ' + esc(name)}</div>
    <div class="tile-actions">
      <button data-act="focus" title="Destacar">${ICON.focus}</button>
      <button data-act="full" title="Tela cheia">${ICON.full}</button>
    </div>`;
  tile.prepend(v);
  tile.addEventListener('click', (ev) => {
    const act = ev.target.closest('button')?.dataset.act;
    if (act === 'full') document.fullscreenElement ? document.exitFullscreen() : tile.requestFullscreen();
    if (act === 'focus') {
      const on = !tile.classList.contains('focus');
      document.querySelectorAll('.screen-tile.focus').forEach((t) => t.classList.remove('focus'));
      tile.classList.toggle('focus', on);
    }
  });
  tile.addEventListener('dblclick', () => (document.fullscreenElement ? document.exitFullscreen() : tile.requestFullscreen()));
  $('#screens').append(tile);
  v.play().catch(() => {});
  updateStageMode();
  return tile;
}

function updateStageMode() {
  const any = $('#screens').children.length > 0;
  $('#stage').classList.toggle('has-screens', any);
  $('#stage').classList.toggle('no-screens', !any);
}

/* ---------------- Indicador de quem está falando ---------------- */
function addMeter(key, stream) {
  if (!S.audioCtx) return;
  const old = S.meters.get(key);
  if (old && old.sid === stream.id) return;
  if (old) old.src.disconnect();
  const src = S.audioCtx.createMediaStreamSource(stream);
  const an = S.audioCtx.createAnalyser();
  an.fftSize = 512;
  src.connect(an);
  S.meters.set(key, { src, an, buf: new Float32Array(an.fftSize), sid: stream.id });
}
function removeMeter(key) {
  const m = S.meters.get(key);
  if (m) { try { m.src.disconnect(); } catch {} S.meters.delete(key); }
}
function startMeters() {
  clearInterval(S.meterTimer);
  S.meterTimer = setInterval(() => {
    const now = new Set();
    for (const [key, m] of S.meters) {
      const muted = key === 'me' ? S.muted : S.peers.get(key)?.muted;
      if (muted) continue;
      m.an.getFloatTimeDomainData(m.buf);
      let sum = 0;
      for (const v of m.buf) sum += v * v;
      if (Math.sqrt(sum / m.buf.length) > 0.015) now.add(key);
    }
    for (const k of new Set([...now, ...S.speaking])) {
      if (now.has(k) === S.speaking.has(k)) continue;
      document.querySelectorAll(`[data-id="${k}"]`).forEach((el) => el.classList.toggle('speaking', now.has(k)));
    }
    S.speaking = now;
  }, 100);
}

/* ---------------- Interface ---------------- */
function people() {
  const me = { id: 'me', name: S.name, you: true, muted: S.muted || !hasMic(), deafened: S.deafened, sharing: !!S.screen, conn: '' };
  const others = [...S.peers.values()].map((p) => ({
    id: p.id, name: p.name, muted: p.muted, deafened: p.deafened, sharing: p.sharing, volume: p.volume,
    conn: { connecting: 'conectando…', failed: 'falhou (rede bloqueada?)', disconnected: 'instável…' }[p.pc.connectionState] || '',
  }));
  return [me, ...others];
}

function render() {
  if (!S.welcomed) return;
  const list = people();
  $('#count').textContent = list.length;

  $('#people').innerHTML = list.map((p) => `
    <li class="person${S.speaking.has(p.id) ? ' speaking' : ''}" data-id="${p.id}">
      <div class="avatar" style="background:${color(p.name)}">${esc(initial(p.name))}</div>
      <span class="pname">${esc(p.name)}${p.you ? ' (você)' : ''}</span>
      <span class="badges">
        ${p.sharing ? '<span class="live">AO VIVO</span>' : ''}
        ${p.muted ? `<span class="red">${ICON.micOff}</span>` : ''}
        ${p.deafened ? `<span class="red">${ICON.headOff}</span>` : ''}
      </span>
    </li>`).join('');

  $('#cards').innerHTML = list.map((p) => `
    <div class="card${S.speaking.has(p.id) ? ' speaking' : ''}" data-id="${p.id}">
      ${p.conn ? `<div class="conn">${p.conn}</div>` : ''}
      <div class="avatar" style="background:${color(p.name)}">${esc(initial(p.name))}</div>
      <div class="card-name"><span>${esc(p.name)}</span>${p.muted ? ICON.micOff : ''}${p.deafened ? ICON.headOff : ''}</div>
      ${p.you ? '' : `<label class="vol" title="Volume de ${esc(p.name)}">vol
        <input type="range" min="0" max="1" step="0.05" value="${p.volume}" data-vol="${p.id}"></label>`}
    </div>`).join('');

  updateControls();
}

function updateControls() {
  const mic = $('#btn-mic');
  mic.innerHTML = S.muted || !hasMic() ? ICON.micOff : ICON.mic;
  mic.classList.toggle('off', S.muted || !hasMic());
  const deaf = $('#btn-deafen');
  deaf.innerHTML = S.deafened ? ICON.headOff : ICON.head;
  deaf.classList.toggle('off', S.deafened);
  const scr = $('#btn-screen');
  scr.innerHTML = ICON.screen;
  scr.classList.toggle('on', !!S.screen);
  scr.title = S.screen ? 'Parar de compartilhar' : 'Compartilhar tela';
  $('#btn-leave').innerHTML = ICON.leave;
}

function showApp() {
  $('#join-screen').hidden = true;
  $('#app').hidden = false;
  $('#room-name').textContent = S.room.toLowerCase();
  $('#me-name').textContent = S.name;
  $('#me-avatar').textContent = initial(S.name);
  $('#me-avatar').style.background = color(S.name);
  $('#me-avatar').parentElement.dataset.id = 'me';
}

/* ---------------- Ações ---------------- */
function toggleMute() {
  if (!hasMic()) return;
  if (S.deafened && S.muted) { toggleDeafen(); return; } // desmutar também tira o ensurdecer
  S.muted = !S.muted;
  S.local.getAudioTracks().forEach((t) => (t.enabled = !S.muted));
  broadcastState();
  render();
}

function toggleDeafen() {
  S.deafened = !S.deafened;
  if (S.deafened) {
    S.mutedBeforeDeafen = S.muted;
    S.muted = true;
  } else {
    S.muted = S.mutedBeforeDeafen;
  }
  if (S.local) S.local.getAudioTracks().forEach((t) => (t.enabled = !S.muted));
  document.querySelectorAll('#audio-sink audio').forEach((a) => (a.muted = S.deafened));
  broadcastState();
  render();
}

async function toggleScreen() {
  if (S.screen) return stopScreen();
  if (!navigator.mediaDevices.getDisplayMedia) return alert('Seu navegador não permite compartilhar a tela. Use Chrome ou Edge.');
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 30, max: 60 } },
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      systemAudio: 'include',
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'include',
    });
  } catch (e) {
    if (e.name !== 'NotAllowedError') alert('Não foi possível compartilhar a tela: ' + e.message);
    return;
  }
  S.screen = stream;
  const vt = stream.getVideoTracks()[0];
  if (vt) {
    vt.contentHint = 'detail';
    vt.addEventListener('ended', stopScreen); // botão "parar" do próprio navegador
  }
  for (const peer of S.peers.values()) {
    peer.screenSenders = stream.getTracks().map((t) => peer.pc.addTrack(t, stream));
  }
  S.screenTile = addScreenTile(S.name, stream, 'me');
  broadcastState();
  render();
}

function stopScreen() {
  if (!S.screen) return;
  S.screen.getTracks().forEach((t) => t.stop());
  for (const peer of S.peers.values()) {
    for (const snd of peer.screenSenders) {
      try { peer.pc.removeTrack(snd); } catch {}
    }
    peer.screenSenders = [];
  }
  S.screen = null;
  if (S.screenTile) { S.screenTile.remove(); S.screenTile = null; }
  updateStageMode();
  broadcastState();
  render();
}

function cleanup() {
  clearTimeout(S.failTimer);
  if (S.es) { S.es.close(); S.es = null; }
  for (const id of [...S.peers.keys()]) removePeer(id);
  if (S.screen) { S.screen.getTracks().forEach((t) => t.stop()); S.screen = null; }
  if (S.screenTile) { S.screenTile.remove(); S.screenTile = null; }
  if (S.local) { S.local.getTracks().forEach((t) => t.stop()); S.local = null; }
  clearInterval(S.meterTimer);
  for (const k of [...S.meters.keys()]) removeMeter(k);
  if (S.audioCtx) { S.audioCtx.close().catch(() => {}); S.audioCtx = null; }
  S.speaking.clear();
  S.welcomed = false;
  S.id = S.token = null;
  S.muted = S.deafened = false;
  $('#screens').innerHTML = '';
  updateStageMode();
}

function leave() {
  cleanup();
  setStatus('');
  $('#app').hidden = true;
  $('#join-screen').hidden = false;
  showJoinError('');
}

async function join(ev) {
  ev.preventDefault();
  showJoinError('');
  const name = $('#name').value.trim();
  const room = $('#room').value.trim();
  if (!name || !room) return;

  let base;
  try { base = normalizeServer($('#server').value); } catch { return showJoinError('Endereço do anfitrião inválido.'); }
  if (base === location.origin) base = '';

  if (!window.isSecureContext || !navigator.mediaDevices) {
    return showJoinError(`O navegador só libera microfone em "localhost". Rode o programa neste PC e abra http://localhost:3000 (não use o IP de outra pessoa na barra de endereço).`);
  }

  localStorage.setItem('name', name);
  localStorage.setItem('room', room);
  localStorage.setItem('server', $('#server').value.trim());

  $('#join-btn').disabled = true;
  $('#join-btn').textContent = 'Conectando…';

  // Criado já no clique para o navegador permitir o áudio.
  S.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    S.local = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
  } catch (e) {
    console.warn('Sem microfone', e);
    S.local = new MediaStream();
  }
  S.audioCtx.resume().catch(() => {});
  if (hasMic()) addMeter('me', S.local);
  startMeters();

  S.base = base;
  S.name = name;
  S.room = room;
  connect();
}

/* ---------------- Inicialização ---------------- */
function init() {
  const params = new URLSearchParams(location.search);
  $('#name').value = localStorage.getItem('name') || '';
  $('#room').value = params.get('room') || localStorage.getItem('room') || 'geral';
  $('#server').value = params.get('server') ?? localStorage.getItem('server') ?? '';

  $('#join-form').addEventListener('submit', join);
  $('#btn-mic').addEventListener('click', toggleMute);
  $('#btn-deafen').addEventListener('click', toggleDeafen);
  $('#btn-screen').addEventListener('click', toggleScreen);
  $('#btn-leave').addEventListener('click', leave);

  $('#cards').addEventListener('input', (ev) => {
    const id = ev.target.dataset.vol;
    const peer = id && S.peers.get(id);
    if (!peer) return;
    peer.volume = Number(ev.target.value);
    localStorage.setItem('vol:' + peer.name, peer.volume);
    for (const e of peer.streams.values()) if (e.audio) e.audio.volume = peer.volume;
  });

  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && ev.key.toLowerCase() === 'm' && S.welcomed) {
      ev.preventDefault();
      toggleMute();
    }
  });
  window.addEventListener('beforeunload', () => { if (S.es) S.es.close(); });

  // Mostra ao anfitrião quais endereços passar para os amigos.
  fetch('/info').then((r) => r.json()).then((info) => {
    if (!info.addresses || !info.addresses.length) return;
    const box = $('#host-info');
    box.innerHTML = '<b>Vai ser o anfitrião?</b> Deixe o endereço vazio e passe aos amigos:<br>' +
      info.addresses.map((a) => `<code>${esc(a.address)}:${info.port}</code> — ${esc(a.kind)}`).join('<br>');
    box.hidden = false;
  }).catch(() => {});
}

init();
