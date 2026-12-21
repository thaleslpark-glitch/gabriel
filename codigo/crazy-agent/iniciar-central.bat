@echo off
title Crazy Agent - Central
cd /d "%~dp0"
:loop
node src\central.js
echo A central parou. Reiniciando em 5 segundos (feche a janela para parar)...
timeout /t 5 >nul
goto loop
