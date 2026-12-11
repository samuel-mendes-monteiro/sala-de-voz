// Conversa com o servidor do anfitrião: recebe avisos por SSE e envia por POST.
import { S, hasMic } from './state.js';
import { JOIN_TIMEOUT } from './config.js';

// Mensagens vão em fila (ordem garantida: oferta chega antes dos candidatos ICE).
export function signal(to, data) {
  const body = JSON.stringify({ room: S.room, from: S.id, token: S.token, to, data });
  const base = S.base;
  S.sendChain = S.sendChain
    .then(() => fetch(`${base}/signal`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body }))
    .catch((e) => console.warn('Falha ao enviar sinal', e));
}

export const stateMsg = () => ({
  state: {
    name: S.name,
    muted: S.muted || !hasMic(),
    deafened: S.deafened,
    sharing: !!S.screen,
    mic: S.local ? S.local.id : null,
  },
});

export const broadcastState = () => S.id && signal('*', stateMsg());

/**
 * Abre o fluxo de eventos da sala.
 * handlers: { welcome, join, leave, signal, lost, fail }
 */
export function connect(handlers) {
  const url = `${S.base}/events?room=${encodeURIComponent(S.room)}&name=${encodeURIComponent(S.name)}`;
  const es = new EventSource(url);
  S.es = es;
  S.welcomed = false;
  S.failTimer = setTimeout(() => { if (!S.welcomed) handlers.fail(); }, JOIN_TIMEOUT);

  const on = (ev, fn) => es.addEventListener(ev, (e) => {
    try { fn(JSON.parse(e.data)); } catch (err) { console.error(err); }
  });
  on('welcome', (d) => { clearTimeout(S.failTimer); handlers.welcome(d); });
  on('join', handlers.join);
  on('leave', handlers.leave);
  on('signal', handlers.signal);
  es.onerror = () => { if (S.welcomed) handlers.lost(); };
}

export function disconnect() {
  clearTimeout(S.failTimer);
  if (S.es) { S.es.close(); S.es = null; }
}
