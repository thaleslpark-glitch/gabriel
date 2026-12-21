@echo off
title Crazy Agent - Trabalhador
cd /d "%~dp0"
:loop
node src\trabalhador.js
echo O trabalhador parou. Reiniciando em 5 segundos (feche a janela para parar)...
timeout /t 5 >nul
goto loop
