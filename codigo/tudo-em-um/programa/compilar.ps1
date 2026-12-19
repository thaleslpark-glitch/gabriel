# Compila o TudoEmUm.exe com o compilador que ja vem no Windows. Nao instala nada.
$ErrorActionPreference = 'Stop'
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /target:winexe /platform:anycpu /optimize+ /codepage:65001 "/win32icon:$PSScriptRoot\icone.ico" "/out:$PSScriptRoot\TudoEmUm.exe" `
  /r:System.dll /r:System.Core.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll `
  "$PSScriptRoot\Programa.cs" "$PSScriptRoot\Analisador.cs"
if ($LASTEXITCODE) { throw 'Falhou ao compilar' }
