#!/usr/bin/env node
/*
 * Gera executáveis únicos (sem precisar instalar Node) usando o Bun.
 *
 *   npx bun build.js         ou   bun build.js
 *
 * Saída em dist/:
 *   SalaDeVoz-Windows.exe, SalaDeVoz-Mac (Apple Silicon: M1/M2/M3...)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const ENTRY = path.join(ROOT, '.build-entry.js');
const BUN = process.env.BUN || process.execPath; // rodando via bun, execPath é o próprio bun

const TARGETS = [
  { target: 'bun-windows-x64', out: 'SalaDeVoz-Windows.exe' },
  { target: 'bun-darwin-arm64', out: 'SalaDeVoz-Mac' },
];

// 1) Embute os arquivos de public/ em um ponto de entrada.
const files = {};
function embed(dir, prefix) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) embed(full, `${prefix}${entry.name}/`);
    else files[prefix + entry.name] = fs.readFileSync(full, 'utf8');
  }
}
embed(path.join(ROOT, 'public'), '/');
fs.writeFileSync(ENTRY, [
  '// Arquivo gerado por build.js — não editar.',
  `globalThis.__SALA_FILES__ = ${JSON.stringify(files)};`,
  "if (!process.argv.includes('--no-open')) process.argv.push('--open');",
  "require('./server.js');",
  '',
].join('\n'));

// 2) Compila para cada sistema.
fs.mkdirSync(DIST, { recursive: true });
for (const t of TARGETS) {
  const out = path.join(DIST, t.out);
  console.log(`> ${t.out}  (${t.target})`);
  execFileSync(BUN, ['build', ENTRY, '--compile', '--minify', `--target=${t.target}`, '--outfile', out], { stdio: 'inherit' });
}
fs.unlinkSync(ENTRY);
console.log('\nPronto! Arquivos em dist/');
