'use strict';
// Descobre os IPs desta máquina e abre o navegador.

const os = require('os');
const { exec } = require('child_process');

const ORDER = { 'Radmin VPN': 0, Tailscale: 1, ZeroTier: 2, 'Rede local': 3 };

function classify(address, iface) {
  const [x, y] = address.split('.').map(Number);
  if (x === 26 || /radmin/i.test(iface)) return 'Radmin VPN';
  if (x === 100 && y >= 64 && y <= 127) return 'Tailscale';
  if (/^zt|zerotier/i.test(iface)) return 'ZeroTier';
  if (x === 169 && y === 254) return null; // endereço automático inútil
  return 'Rede local';
}

// IPs IPv4 que os amigos podem usar para chegar aqui (VPNs primeiro).
function lanAddresses() {
  const out = [];
  for (const [iface, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if ((a.family !== 'IPv4' && a.family !== 4) || a.internal) continue;
      const kind = classify(a.address, iface);
      if (kind) out.push({ address: a.address, iface, kind });
    }
  }
  return out.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"`
    : process.platform === 'darwin' ? `open "${url}"`
    : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

module.exports = { lanAddresses, openBrowser };
