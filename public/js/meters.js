// Indicador de quem está falando (borda verde), medindo o volume de cada stream.
import { S } from './state.js';
import { SPEAKING_THRESHOLD } from './config.js';

export function addMeter(key, stream) {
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

export function removeMeter(key) {
  const m = S.meters.get(key);
  if (!m) return;
  try { m.src.disconnect(); } catch {}
  S.meters.delete(key);
}

function isMuted(key) {
  return key === 'me' ? S.muted : S.peers.get(key)?.muted;
}

function rms(m) {
  m.an.getFloatTimeDomainData(m.buf);
  let sum = 0;
  for (const v of m.buf) sum += v * v;
  return Math.sqrt(sum / m.buf.length);
}

export function startMeters() {
  clearInterval(S.meterTimer);
  S.meterTimer = setInterval(() => {
    const now = new Set();
    for (const [key, m] of S.meters) {
      if (!isMuted(key) && rms(m) > SPEAKING_THRESHOLD) now.add(key);
    }
    // Só mexe no DOM de quem mudou.
    for (const k of new Set([...now, ...S.speaking])) {
      if (now.has(k) === S.speaking.has(k)) continue;
      document.querySelectorAll(`[data-id="${k}"]`).forEach((el) => el.classList.toggle('speaking', now.has(k)));
    }
    S.speaking = now;
  }, 100);
}

export function stopMeters() {
  clearInterval(S.meterTimer);
  for (const k of [...S.meters.keys()]) removeMeter(k);
  S.speaking.clear();
}
