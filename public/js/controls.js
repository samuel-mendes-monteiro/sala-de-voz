// Botões do painel: microfone, ensurdecer e compartilhar tela.
import { S, hasMic } from './state.js';
import { broadcastState } from './signaling.js';
import { render, addScreenTile, updateStageMode } from './ui.js';
import { setDeafened } from './remote-media.js';
import { addScreenToPeers, removeScreenFromPeers } from './peers.js';

function applyMicEnabled() {
  if (S.local) S.local.getAudioTracks().forEach((t) => (t.enabled = !S.muted));
}

export function toggleMute() {
  if (!hasMic()) return;
  if (S.deafened && S.muted) return toggleDeafen(); // desmutar também tira o ensurdecer
  S.muted = !S.muted;
  applyMicEnabled();
  broadcastState();
  render();
}

export function toggleDeafen() {
  S.deafened = !S.deafened;
  if (S.deafened) {
    S.mutedBeforeDeafen = S.muted;
    S.muted = true;
  } else {
    S.muted = S.mutedBeforeDeafen;
  }
  applyMicEnabled();
  setDeafened(S.deafened);
  broadcastState();
  render();
}

const DISPLAY_OPTIONS = {
  video: { frameRate: { ideal: 30, max: 60 } },
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  systemAudio: 'include',
  selfBrowserSurface: 'exclude',
  surfaceSwitching: 'include',
};

export async function toggleScreen() {
  if (S.screen) return stopScreen();
  if (!navigator.mediaDevices.getDisplayMedia) {
    return alert('Seu navegador não permite compartilhar a tela. Use Chrome ou Edge.');
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia(DISPLAY_OPTIONS);
  } catch (e) {
    // NotAllowed/Abort = a pessoa cancelou no seletor.
    if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') alert('Não foi possível compartilhar a tela: ' + e.message);
    return;
  }
  S.screen = stream;
  const vt = stream.getVideoTracks()[0];
  if (vt) {
    vt.contentHint = 'detail';
    vt.addEventListener('ended', stopScreen); // botão "parar" do próprio navegador
  }
  addScreenToPeers(stream);
  S.screenTile = addScreenTile(S.name, stream, 'me');
  broadcastState();
  render();
}

export function stopScreen() {
  if (!S.screen) return;
  S.screen.getTracks().forEach((t) => t.stop());
  removeScreenFromPeers();
  S.screen = null;
  if (S.screenTile) { S.screenTile.remove(); S.screenTile = null; }
  updateStageMode();
  broadcastState();
  render();
}
