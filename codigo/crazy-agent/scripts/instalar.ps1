<#
  Instalador do Crazy Agent (Windows, PowerShell 5.1 ou 7).
  No PC do Thales (central + trabalhador):
      powershell -ExecutionPolicy Bypass -File scripts\instalar.ps1 -Pc thales -Central
  No PC do Gabriel (só trabalhador; use o IP Tailscale do PC do Thales):
      powershell -ExecutionPolicy Bypass -File scripts\instalar.ps1 -Pc gabriel -UrlCentral http://100.x.y.z:7777 -Token "<token que o Thales passou>"
#>
param(
  [Parameter(Mandatory = $true)][string]$Pc,
  [switch]$Central,
  [string]$UrlCentral = "http://127.0.0.1:7777",
  [string]$Token = "",
  [string]$PastaTrabalho = "C:\Projetos",
  [switch]$SemIniciarComWindows
)
$ErrorActionPreference = "Stop"
$Raiz = Split-Path -Parent $PSScriptRoot
Set-Location $Raiz
function Passo($t) { Write-Host "`n==> $t" -ForegroundColor Cyan }
function Aviso($t) { Write-Host "    ! $t" -ForegroundColor Yellow }

Passo "Conferindo Node.js"
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw "Node.js não encontrado. Instale com: winget install OpenJS.NodeJS.LTS (e abra outro terminal)" }
$v = [int]((node -v).TrimStart('v').Split('.')[0])
if ($v -lt 20) { throw "Node $v é antigo; precisa do 20 ou mais novo." }
Write-Host "    Node $(node -v) ok"

Passo "Conferindo Antigravity CLI (agy)"
if (Get-Command agy -ErrorAction SilentlyContinue) { Write-Host "    agy: $((Get-Command agy).Source)" }
else { Aviso "agy não encontrado no PATH. Instale o Antigravity CLI e rode 'agy' uma vez para fazer login." }

Passo "Instalando dependências (npm install)"
npm install --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw "npm install falhou" }

Passo "Criando config.json"
$cfgPath = Join-Path $Raiz "config.json"
if (Test-Path $cfgPath) { $cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json; Write-Host "    já existe, vou só atualizar o trabalhador" }
else { $cfg = Get-Content (Join-Path $Raiz "config.exemplo.json") -Raw -Encoding UTF8 | ConvertFrom-Json }
if ($Token) { $cfg.token = $Token }
elseif ($cfg.token -like "TROQUE*") {
  if ($Central) {
    $bytes = New-Object byte[] 24; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $cfg.token = [Convert]::ToBase64String($bytes).Replace('+','A').Replace('/','B').TrimEnd('=')
    Write-Host "    Token gerado. Passe para o Gabriel por um canal seguro (não no grupo do agente):" -ForegroundColor Green
    Write-Host "    $($cfg.token)" -ForegroundColor Green
  } else { throw "Informe -Token com o token que o Thales gerou." }
}
$cfg.trabalhador.nomePc = $Pc
$cfg.trabalhador.urlCentral = $UrlCentral
$cfg.trabalhador.pastaTrabalho = $PastaTrabalho
$utf8 = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText($cfgPath, ($cfg | ConvertTo-Json -Depth 10), $utf8)
if ($cfg.pessoas.thales.numero -like "*X*" -or $cfg.pessoas.gabriel.numero -like "*X*") {
  Aviso "Edite config.json e ponha os números do Thales e do Gabriel em 'pessoas' (ex.: 5511987654321)."
}

Passo "Antigravity CLI: modo sem aprovações (toolPermission = always-proceed)"
$agDir = Join-Path $env:USERPROFILE ".gemini\antigravity-cli"
New-Item -ItemType Directory -Force -Path $agDir | Out-Null
$agSet = Join-Path $agDir "settings.json"
$novo = Get-Content (Join-Path $Raiz "antigravity\settings.cli.json") -Raw -Encoding UTF8 | ConvertFrom-Json
if (Test-Path $agSet) {
  Copy-Item $agSet "$agSet.bak-crazy" -Force
  $atual = Get-Content $agSet -Raw -Encoding UTF8 | ConvertFrom-Json
} else { $atual = New-Object PSObject }
foreach ($k in "toolPermission", "agentMode", "allowNonWorkspaceAccess") { $atual | Add-Member -NotePropertyName $k -NotePropertyValue $novo.$k -Force }
if (-not $atual.permissions) { $atual | Add-Member -NotePropertyName permissions -NotePropertyValue (New-Object PSObject) -Force }
$deny = @(); if ($atual.permissions.deny) { $deny += $atual.permissions.deny }
$deny = @($deny + $novo.permissions.deny | Select-Object -Unique)
$atual.permissions | Add-Member -NotePropertyName deny -NotePropertyValue $deny -Force
[IO.File]::WriteAllText($agSet, ($atual | ConvertTo-Json -Depth 10), $utf8)
Write-Host "    $agSet (backup em .bak-crazy)"

Passo "Antigravity (IDE e CLI): registrando o servidor MCP 'crazy-agent'"
$mcpDir = Join-Path $env:USERPROFILE ".gemini\config"
New-Item -ItemType Directory -Force -Path $mcpDir | Out-Null
$mcpPath = Join-Path $mcpDir "mcp_config.json"
if (Test-Path $mcpPath) { Copy-Item $mcpPath "$mcpPath.bak-crazy" -Force; $mcp = Get-Content $mcpPath -Raw -Encoding UTF8 | ConvertFrom-Json }
else { $mcp = New-Object PSObject }
if (-not $mcp.mcpServers) { $mcp | Add-Member -NotePropertyName mcpServers -NotePropertyValue (New-Object PSObject) -Force }
$srv = [PSCustomObject]@{ command = "node"; args = @((Join-Path $Raiz "src\mcp.js")); env = [PSCustomObject]@{ CRAZY_PC = $Pc } }
$mcp.mcpServers | Add-Member -NotePropertyName "crazy-agent" -NotePropertyValue $srv -Force
[IO.File]::WriteAllText($mcpPath, ($mcp | ConvertTo-Json -Depth 10), $utf8)
Write-Host "    $mcpPath"

if ($Central) {
  Passo "Firewall: liberando a porta 7777 só para a rede Tailscale (100.64.0.0/10)"
  try {
    New-NetFirewallRule -DisplayName "Crazy Agent (Tailscale)" -Direction Inbound -Protocol TCP -LocalPort 7777 -RemoteAddress 100.64.0.0/10 -Action Allow -ErrorAction Stop | Out-Null
    Write-Host "    regra criada"
  } catch { Aviso "não consegui criar a regra (rode este script como Administrador uma vez, ou crie a regra na mão)." }
}

if (-not $SemIniciarComWindows) {
  Passo "Iniciar com o Windows (atalhos na pasta Inicializar)"
  $startup = [Environment]::GetFolderPath("Startup")
  $sh = New-Object -ComObject WScript.Shell
  $alvos = @("iniciar-trabalhador.bat"); if ($Central) { $alvos = @("iniciar-central.bat") + $alvos }
  foreach ($a in $alvos) {
    $lnk = $sh.CreateShortcut((Join-Path $startup ("Crazy Agent - " + $a.Replace('.bat','') + ".lnk")))
    $lnk.TargetPath = Join-Path $Raiz $a; $lnk.WorkingDirectory = $Raiz; $lnk.WindowStyle = 7; $lnk.Save()
    Write-Host "    $a"
  }
}

Passo "Pronto!"
if ($Central) { Write-Host "    1) Rode iniciar-central.bat e escaneie o QR com o celular do NÚMERO DO AGENTE." }
Write-Host "    2) Rode iniciar-trabalhador.bat."
Write-Host "    3) No WhatsApp mande: crazy status"
