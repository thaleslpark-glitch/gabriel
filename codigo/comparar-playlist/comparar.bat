@echo off
chcp 65001 >nul
if "%~1"=="" (
  echo Arraste o CSV da playlist ^(exportado no Exportify^) em cima deste arquivo.
  pause
  exit /b
)
set "PASTA="
set /p "PASTA=Pasta das suas musicas (ex.: D:\Musicas): "
set "PASTA=%PASTA:"=%"
if "%PASTA%"=="" set "PASTA=%USERPROFILE%\Music"
python "%~dp0comparar_playlist.py" "%~1" --pastas "%PASTA%"
pause
