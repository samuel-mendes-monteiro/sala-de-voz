// Estado global da sessão. Um único objeto compartilhado entre os módulos.
export const S = {
  // conexão com o anfitrião
  base: '', id: null, token: null, room: '', name: '',
  es: null, welcomed: false, failTimer: null,
  sendChain: Promise.resolve(),

  // pessoas na sala: id -> peer (ver peers.js)
  peers: new Map(),

  // mídia local
  local: null,        // stream do microfone
  screen: null,       // stream da tela
  screenTile: null,   // prévia da própria tela
  muted: false, deafened: false, mutedBeforeDeafen: false,

  // indicador de fala
  audioCtx: null, meters: new Map(), meterTimer: null, speaking: new Set(),
};

export const hasMic = () => !!(S.local && S.local.getAudioTracks().length);
