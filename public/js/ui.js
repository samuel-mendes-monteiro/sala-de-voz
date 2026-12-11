// Tudo que desenha na tela: lista de pessoas, cartões, telas e botões.
import { S, hasMic } from './state.js';
import { $, esc, initial, color } from './utils.js';
import { ICON } from './icons.js';

const CONN_LABEL = { connecting: 'conectando…', failed: 'falhou (rede bloqueada?)', disconnected: 'instável…' };

export function setStatus(text) {
  const el = $('#status');
  el.textContent = text || '';
  el.hidden = !text;
}

export function showJoinError(text) {
  const el = $('#join-error');
  el.textContent = text;
  el.hidden = !text;
  setJoinBusy(false);
}

export function setJoinBusy(busy) {
  $('#join-btn').disabled = busy;
  $('#join-btn').textContent = busy ? 'Conectando…' : 'Entrar na sala';
}

export function showApp() {
  $('#join-screen').hidden = true;
  $('#app').hidden = false;
  $('#room-name').textContent = S.room.toLowerCase();
  $('#me-name').textContent = S.name;
  $('#me-avatar').textContent = initial(S.name);
  $('#me-avatar').style.background = color(S.name);
  $('#me-avatar').parentElement.dataset.id = 'me';
}

export function showJoinScreen() {
  setStatus('');
  $('#app').hidden = true;
  $('#join-screen').hidden = false;
  showJoinError('');
}

/* ---------- Pessoas ---------- */
function people() {
  const me = { id: 'me', name: S.name, you: true, muted: S.muted || !hasMic(), deafened: S.deafened, sharing: !!S.screen, conn: '' };
  const others = [...S.peers.values()].map((p) => ({
    id: p.id, name: p.name, muted: p.muted, deafened: p.deafened, sharing: p.sharing, volume: p.volume,
    conn: CONN_LABEL[p.pc.connectionState] || '',
  }));
  return [me, ...others];
}

const avatar = (p) => `<div class="avatar" style="background:${color(p.name)}">${esc(initial(p.name))}</div>`;
const speakingClass = (p) => (S.speaking.has(p.id) ? ' speaking' : '');

const personItem = (p) => `
  <li class="person${speakingClass(p)}" data-id="${p.id}">
    ${avatar(p)}
    <span class="pname">${esc(p.name)}${p.you ? ' (você)' : ''}</span>
    <span class="badges">
      ${p.sharing ? '<span class="live">AO VIVO</span>' : ''}
      ${p.muted ? `<span class="red">${ICON.micOff}</span>` : ''}
      ${p.deafened ? `<span class="red">${ICON.headOff}</span>` : ''}
    </span>
  </li>`;

const personCard = (p) => `
  <div class="card${speakingClass(p)}" data-id="${p.id}">
    ${p.conn ? `<div class="conn">${p.conn}</div>` : ''}
    ${avatar(p)}
    <div class="card-name"><span>${esc(p.name)}</span>${p.muted ? ICON.micOff : ''}${p.deafened ? ICON.headOff : ''}</div>
    ${p.you ? '' : `<label class="vol" title="Volume de ${esc(p.name)}">vol
      <input type="range" min="0" max="1" step="0.05" value="${p.volume}" data-vol="${p.id}"></label>`}
  </div>`;

export function render() {
  if (!S.welcomed) return;
  const list = people();
  $('#count').textContent = list.length;
  $('#people').innerHTML = list.map(personItem).join('');
  $('#cards').innerHTML = list.map(personCard).join('');
  updateControls();
}

export function updateControls() {
  const micOff = S.muted || !hasMic();
  const mic = $('#btn-mic');
  mic.innerHTML = micOff ? ICON.micOff : ICON.mic;
  mic.classList.toggle('off', micOff);

  const deaf = $('#btn-deafen');
  deaf.innerHTML = S.deafened ? ICON.headOff : ICON.head;
  deaf.classList.toggle('off', S.deafened);

  const scr = $('#btn-screen');
  scr.innerHTML = ICON.screen;
  scr.classList.toggle('on', !!S.screen);
  scr.title = S.screen ? 'Parar de compartilhar' : 'Compartilhar tela';

  $('#btn-leave').innerHTML = ICON.leave;
}

/* ---------- Telas compartilhadas ---------- */
const toggleFullscreen = (el) => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen());

export function addScreenTile(name, stream, ownerId) {
  const tile = document.createElement('div');
  tile.className = 'screen-tile';
  tile.dataset.owner = ownerId;

  const video = document.createElement('video');
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true; // o som da tela toca pelo elemento de áudio
  video.srcObject = stream;

  tile.innerHTML = `<div class="tile-label">${ownerId === 'me' ? 'Sua tela' : 'Tela de ' + esc(name)}</div>
    <div class="tile-actions">
      <button data-act="focus" title="Destacar">${ICON.focus}</button>
      <button data-act="full" title="Tela cheia">${ICON.full}</button>
    </div>`;
  tile.prepend(video);

  tile.addEventListener('click', (ev) => {
    const act = ev.target.closest('button')?.dataset.act;
    if (act === 'full') toggleFullscreen(tile);
    if (act === 'focus') {
      const on = !tile.classList.contains('focus');
      document.querySelectorAll('.screen-tile.focus').forEach((t) => t.classList.remove('focus'));
      tile.classList.toggle('focus', on);
    }
  });
  tile.addEventListener('dblclick', () => toggleFullscreen(tile));

  $('#screens').append(tile);
  video.play().catch(() => {});
  updateStageMode();
  return tile;
}

export function clearScreens() {
  $('#screens').innerHTML = '';
  updateStageMode();
}

export function updateStageMode() {
  const any = $('#screens').children.length > 0;
  $('#stage').classList.toggle('has-screens', any);
  $('#stage').classList.toggle('no-screens', !any);
}

/* ---------- Tela de entrada ---------- */
export async function showHostInfo() {
  try {
    const info = await (await fetch('/info')).json();
    if (!info.addresses || !info.addresses.length) return;
    const box = $('#host-info');
    box.innerHTML = '<b>Vai ser o anfitrião?</b> Deixe o endereço vazio e passe aos amigos:<br>' +
      info.addresses.map((a) => `<code>${esc(a.address)}:${info.port}</code> — ${esc(a.kind)}`).join('<br>');
    box.hidden = false;
  } catch {}
}
