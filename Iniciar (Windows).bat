@echo off
title Sala de Voz
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js nao encontrado. Instale a versao LTS em https://nodejs.org e abra este arquivo de novo.
  start "" https://nodejs.org
  pause
  exit /b 1
)
node server.js --open
pause
