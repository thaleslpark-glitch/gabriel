@echo off
title Crazy Agent - Teste sem WhatsApp
cd /d "%~dp0"
echo Digite ordens como se fosse o Thales no WhatsApp. Ex.: crazy status   /   crazy thales: liste os arquivos da pasta
node src\central.js --sem-whatsapp
pause
