// Rede local / Radmin / Tailscale / ZeroTier não precisam de STUN.
// Se um dia quiser tentar pela internet aberta, troque por:
//   [{ urls: 'stun:stun.l.google.com:19302' }]
export const ICE_SERVERS = [];

// Tempo máximo esperando o anfitrião responder ao entrar (ms).
export const JOIN_TIMEOUT = 8000;

// Volume (RMS) a partir do qual a pessoa é considerada "falando".
export const SPEAKING_THRESHOLD = 0.015;
