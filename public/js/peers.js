// Uma RTCPeerConnection por pessoa (malha P2P), com "perfect negotiation".
// https://developer.mozilla.org/docs/Web/API/WebRTC_API/Perfect_negotiation
import { S } from './state.js';
import { ICE_SERVERS } from './config.js';
import { signal, stateMsg } from './signaling.js';
import { render, updateStageMode } from './ui.js';
import { removeMeter } from './meters.js';
import { onRemoteTrack, refreshStream, dropEntry, dropScreens } from './remote-media.js';

export function createPeer(id, name) {
  if (S.peers.has(id)) return S.peers.get(id);
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
  const peer = {
    id, name, pc,
    polite: S.id < id, makingOffer: false, ignoreOffer: false,
    queue: Promise.resolve(),
    streams: new Map(),     // streamId -> { stream, audio, tile }
    screenSenders: [],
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

// Sinais de cada pessoa são processados em fila, um por vez.
export function onSignal(from, data) {
  if (!data) return;
  const peer = S.peers.get(from) || createPeer(from, data.state?.name || '…');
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
  if (wasSharing && !peer.sharing) dropScreens(peer);
  for (const sid of peer.streams.keys()) refreshStream(peer, sid);
  render();
}

export function removePeer(id) {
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

export function removeAllPeers() {
  for (const id of [...S.peers.keys()]) removePeer(id);
}

// Envia uma tela nova para todos.
export function addScreenToPeers(stream) {
  for (const peer of S.peers.values()) {
    peer.screenSenders = stream.getTracks().map((t) => peer.pc.addTrack(t, stream));
  }
}

export function removeScreenFromPeers() {
  for (const peer of S.peers.values()) {
    for (const snd of peer.screenSenders) {
      try { peer.pc.removeTrack(snd); } catch {}
    }
    peer.screenSenders = [];
  }
}
