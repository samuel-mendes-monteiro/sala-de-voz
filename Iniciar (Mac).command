#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "Node.js não encontrado. Instale a versão LTS em https://nodejs.org e abra este arquivo de novo."
  open "https://nodejs.org"
  read -r -p "Aperte Enter para fechar..."
  exit 1
fi
node server.js --open
