# Copia o Remote Script FocoArranjo para a User Library do Live.
# Nao mexe no AbletonMCP nem em nenhum set. Pode rodar com o Live aberto:
# o script so aparece na lista de Control Surfaces depois que o Live reiniciar.
$origem  = Join-Path $PSScriptRoot "FocoArranjo"
$destino = Join-Path ([Environment]::GetFolderPath("MyDocuments")) "Ableton\User Library\Remote Scripts\FocoArranjo"
New-Item -ItemType Directory -Force $destino | Out-Null
Copy-Item (Join-Path $origem "__init__.py") $destino -Force
Write-Host "FocoArranjo instalado em $destino"

# Atalho na pasta Inicializar, para o AutoHotkey subir junto com o Windows.
$ahk = Join-Path $PSScriptRoot "FocoArranjo.ahk"
$lnk = Join-Path ([Environment]::GetFolderPath("Startup")) "FocoArranjo.lnk"
$ws = New-Object -ComObject WScript.Shell
$s = $ws.CreateShortcut($lnk); $s.TargetPath = $ahk; $s.WorkingDirectory = $PSScriptRoot; $s.Save()
Write-Host "Atalho de inicializacao criado: $lnk"
