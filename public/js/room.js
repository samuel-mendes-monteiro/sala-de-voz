// Entrar e sair da sala.
import { S, hasMic } from './state.js';
import { $, normalizeServer } from './utils.js';
import { connect, disconnect } from './signaling.js';
import { createPeer, removePeer, removeAllPeers, onSignal } from './peers.js';
import { addMeter, startMeters, stopMeters } from './meters.js';
import {
  render, setStatus, showApp, showJoinError, showJoinScreen, setJoinBusy, clearScreens,
} from './ui.js';

const MIC_CONSTRAINTS = {
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  video: false,
};

async function openMic() {
  try {
    return await navigator.mediaDevices.getUserMedia(MIC_CONSTRAINTS);
  } catch (e) {
    console.warn('Sem microfone', e);
    return new MediaStream(); // entra só ouvindo
  }
}

function onWelcome(d) {
  const first = !S.welcomed;
  S.welcomed = true;
  // Reconexão: o servidor nos deu um id novo, então refazemos tudo.
  removeAllPeers();
  S.id = d.id;
  S.token = d.token;
  setStatus(hasMic() ? '' : 'Sem microfone: você só vai ouvir.');
  if (first) showApp();
  for (const p of d.peers) createPeer(p.id, p.name);
  render();
}

function onJoinTimeout() {
  const where = S.base || location.origin;
  cleanup();
  showJoinError(`Não consegui falar com o anfitrião em ${where}. Confira o endereço, se o programa está aberto no PC dele e se vocês estão na mesma rede/VPN.`);
}

const roomHandlers = {
  welcome: onWelcome,
  join: (d) => { createPeer(d.id, d.name); render(); },
  leave: (d) => removePeer(d.id),
  signal: (d) => onSignal(d.from, d.data),
  lost: () => setStatus('Conexão com o anfitrião caiu. Tentando de novo…'),
  fail: onJoinTimeout,
};

export async function join(ev) {
  ev.preventDefault();
  showJoinError('');
  const name = $('#name').value.trim();
  const room = $('#room').value.trim();
  if (!name || !room) return;

  let base;
  try { base = normalizeServer($('#server').value); } catch { return showJoinError('Endereço do anfitrião inválido.'); }
  if (base === location.origin) base = '';

  if (!window.isSecureContext || !navigator.mediaDevices) {
    return showJoinError('O navegador só libera microfone em "localhost". Rode o programa neste PC e abra http://localhost:3000 (não use o IP de outra pessoa na barra de endereço).');
  }

  localStorage.setItem('name', name);
  localStorage.setItem('room', room);
  localStorage.setItem('server', $('#server').value.trim());
  setJoinBusy(true);

  // Criado já no clique para o navegador permitir o áudio.
  S.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  S.local = await openMic();
  S.audioCtx.resume().catch(() => {});
  if (hasMic()) addMeter('me', S.local);
  startMeters();

  S.base = base;
  S.name = name;
  S.room = room;
  connect(roomHandlers);
}

export function cleanup() {
  disconnect();
  removeAllPeers();
  if (S.screen) { S.screen.getTracks().forEach((t) => t.stop()); S.screen = null; }
  if (S.screenTile) { S.screenTile.remove(); S.screenTile = null; }
  if (S.local) { S.local.getTracks().forEach((t) => t.stop()); S.local = null; }
  stopMeters();
  if (S.audioCtx) { S.audioCtx.close().catch(() => {}); S.audioCtx = null; }
  S.welcomed = false;
  S.id = S.token = null;
  S.muted = S.deafened = false;
  clearScreens();
}

export function leave() {
  cleanup();
  showJoinScreen();
}
