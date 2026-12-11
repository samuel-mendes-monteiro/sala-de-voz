/*
 * Sala de Voz — ponto de entrada do cliente.
 *
 *   config.js        ajustes (STUN, tempos)
 *   state.js         estado compartilhado
 *   signaling.js     conversa com o servidor do anfitrião
 *   peers.js         conexões WebRTC (uma por pessoa)
 *   remote-media.js  áudio/vídeo recebido
 *   meters.js        indicador de quem está falando
 *   controls.js      mutar, ensurdecer, compartilhar tela
 *   room.js          entrar/sair da sala
 *   ui.js            desenho da interface
 *   picker.js        seletor de tela (só no app)
 */
import { S } from './state.js';
import { $ } from './utils.js';
import { join, leave } from './room.js';
import { toggleMute, toggleDeafen, toggleScreen } from './controls.js';
import { setPeerVolume } from './remote-media.js';
import { showHostInfo } from './ui.js';
import { initPicker } from './picker.js';

function fillJoinForm() {
  const params = new URLSearchParams(location.search);
  $('#name').value = localStorage.getItem('name') || '';
  $('#room').value = params.get('room') || localStorage.getItem('room') || 'geral';
  $('#server').value = params.get('server') ?? localStorage.getItem('server') ?? '';
}

function bindEvents() {
  $('#join-form').addEventListener('submit', join);
  $('#btn-mic').addEventListener('click', toggleMute);
  $('#btn-deafen').addEventListener('click', toggleDeafen);
  $('#btn-screen').addEventListener('click', toggleScreen);
  $('#btn-leave').addEventListener('click', leave);

  $('#cards').addEventListener('input', (ev) => {
    const peer = S.peers.get(ev.target.dataset.vol);
    if (peer) setPeerVolume(peer, Number(ev.target.value));
  });

  // Ctrl+Shift+M (Cmd+Shift+M no Mac) muta/desmuta.
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && ev.key.toLowerCase() === 'm' && S.welcomed) {
      ev.preventDefault();
      toggleMute();
    }
  });

  window.addEventListener('beforeunload', () => { if (S.es) S.es.close(); });
}

fillJoinForm();
bindEvents();
showHostInfo();
initPicker();

// Para depuração no console do navegador.
window.salaDeVoz = S;
