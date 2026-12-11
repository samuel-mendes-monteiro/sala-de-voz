export const $ = (s) => document.querySelector(s);

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export const initial = (name) => (String(name).trim()[0] || '?').toUpperCase();

const PALETTE = ['#5865f2', '#3ba55c', '#faa61a', '#ed4245', '#eb459e', '#9b59b6', '#1abc9c', '#e67e22'];

// Cor fixa do avatar a partir do nome.
export function color(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

// "26.1.2.3" -> "http://26.1.2.3:3000". Vazio -> '' (mesmo servidor da página).
export function normalizeServer(raw) {
  raw = raw.trim();
  if (!raw) return '';
  if (!/^https?:\/\//i.test(raw)) raw = 'http://' + raw;
  const u = new URL(raw);
  if (!u.port && u.protocol === 'http:') u.port = '3000';
  return u.origin;
}
