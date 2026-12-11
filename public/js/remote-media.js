// Áudio e vídeo que chegam dos outros: cria/remove <audio> e blocos de tela.
import { S } from './state.js';
import { $ } from './utils.js';
import { addScreenTile, updateStageMode } from './ui.js';
import { addMeter } from './meters.js';

export function onRemoteTrack(peer, track, stream) {
  if (!stream) stream = new MediaStream([track]);
  if (!peer.streams.has(stream.id)) {
    peer.streams.set(stream.id, { stream, audio: null, tile: null });
    stream.addEventListener('removetrack', () => refreshStream(peer, stream.id));
  }
  track.addEventListener('ended', () => refreshStream(peer, stream.id));
  refreshStream(peer, stream.id);
}

function createAudio(stream, volume) {
  const a = new Audio();
  a.autoplay = true;
  a.srcObject = stream;
  a.volume = volume;
  a.muted = S.deafened;
  $('#audio-sink').append(a);
  a.play().catch(() => {});
  return a;
}

function removeAudio(a) {
  a.srcObject = null;
  a.remove();
}

// Sincroniza o que está na tela com as faixas vivas de um stream.
export function refreshStream(peer, sid) {
  const e = peer.streams.get(sid);
  if (!e) return;
  const live = (t) => t.readyState === 'live';
  const hasAudio = e.stream.getAudioTracks().some(live);
  const hasVideo = e.stream.getVideoTracks().some(live);

  if (hasAudio && !e.audio) e.audio = createAudio(e.stream, peer.volume);
  else if (!hasAudio && e.audio) { removeAudio(e.audio); e.audio = null; }

  if (hasVideo && !e.tile) e.tile = addScreenTile(peer.name, e.stream, peer.id);
  else if (!hasVideo && e.tile) { e.tile.remove(); e.tile = null; }

  if (sid === peer.mic && hasAudio) addMeter(peer.id, e.stream);
  if (!hasAudio && !hasVideo) peer.streams.delete(sid);
  updateStageMode();
}

export function dropEntry(e) {
  if (e.audio) removeAudio(e.audio);
  if (e.tile) e.tile.remove();
}

// Quando a pessoa para de compartilhar: remove tudo que não é o microfone.
export function dropScreens(peer) {
  for (const [sid, e] of peer.streams) {
    if (sid === peer.mic) continue;
    dropEntry(e);
    peer.streams.delete(sid);
  }
  updateStageMode();
}

export function setPeerVolume(peer, volume) {
  peer.volume = volume;
  localStorage.setItem('vol:' + peer.name, volume);
  for (const e of peer.streams.values()) if (e.audio) e.audio.volume = volume;
}

export function setDeafened(deafened) {
  document.querySelectorAll('#audio-sink audio').forEach((a) => (a.muted = deafened));
}
