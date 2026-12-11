// Seletor de tela do app (Electron). No navegador comum, o próprio navegador mostra o dele.
import { esc } from './utils.js';

const TABS = { screen: 'Telas', window: 'Janelas' };

function buildModal({ sources, audio }, done) {
  let tab = sources.some((s) => s.type === 'screen') ? 'screen' : 'window';
  let selected = null;

  const overlay = document.createElement('div');
  overlay.className = 'picker-overlay';
  overlay.innerHTML = `
    <div class="picker" role="dialog" aria-label="Compartilhar tela">
      <h2>Compartilhar tela</h2>
      <div class="picker-tabs">
        ${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}">${v}</button>`).join('')}
      </div>
      <div class="picker-grid"></div>
      <p class="picker-empty" hidden></p>
      <footer>
        ${audio ? '<label class="picker-audio"><input type="checkbox" checked> Compartilhar áudio do sistema</label>' : '<span class="picker-note">O som do computador só é enviado no Windows.</span>'}
        <div class="picker-actions">
          <button class="picker-cancel">Cancelar</button>
          <button class="primary picker-ok" disabled>Compartilhar</button>
        </div>
      </footer>
    </div>`;

  const grid = overlay.querySelector('.picker-grid');
  const ok = overlay.querySelector('.picker-ok');
  const empty = overlay.querySelector('.picker-empty');

  function draw() {
    overlay.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    const list = sources.filter((s) => s.type === tab);
    grid.innerHTML = list.map((s) => `
      <button class="picker-item${s.id === selected ? ' selected' : ''}" data-id="${esc(s.id)}" title="${esc(s.name)}">
        ${s.thumb ? `<img src="${s.thumb}" alt="">` : '<div class="picker-noimg"></div>'}
        <span>${esc(s.name)}</span>
      </button>`).join('');
    empty.hidden = list.length > 0;
    empty.textContent = window.desktop?.platform === 'darwin'
      ? 'Nada para mostrar. No Mac, permita em Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela e reabra o app.'
      : 'Nada para mostrar.';
    ok.disabled = !selected;
  }

  function close(choice) {
    document.removeEventListener('keydown', onKey);
    overlay.remove();
    done(choice);
  }
  const confirm = () => {
    if (!selected) return;
    const audioBox = overlay.querySelector('.picker-audio input');
    close({ id: selected, audio: !!audioBox?.checked });
  };
  function onKey(ev) {
    if (ev.key === 'Escape') close(null);
    if (ev.key === 'Enter') confirm();
  }

  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) return close(null);
    const tabBtn = ev.target.closest('[data-tab]');
    if (tabBtn) { tab = tabBtn.dataset.tab; selected = null; return draw(); }
    const item = ev.target.closest('.picker-item');
    if (item) { selected = item.dataset.id; return draw(); }
    if (ev.target.closest('.picker-cancel')) return close(null);
    if (ev.target.closest('.picker-ok')) return confirm();
  });
  overlay.addEventListener('dblclick', (ev) => {
    const item = ev.target.closest('.picker-item');
    if (item) { selected = item.dataset.id; confirm(); }
  });
  document.addEventListener('keydown', onKey);

  draw();
  return overlay;
}

export function initPicker() {
  if (!window.desktop) return;
  window.desktop.onPickSource((data) => {
    document.body.append(buildModal(data, (choice) => window.desktop.pickSource(choice)));
  });
}
