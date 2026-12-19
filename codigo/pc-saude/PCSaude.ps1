# PC Saúde — botão flutuante de limpeza, saúde do Windows e análise de discos
# Uso normal: rodar sem parâmetros (abre o botão). As ações pesadas rodam em processo separado:
#   -Acao LimparRapido | LimparProfundo | LiberarRam | Relatorio | RelatorioTecnico | Celular -Arquivo x.json | Verificar
param([string]$Acao = '', [switch]$Silencioso, [string]$Arquivo = '')

$ErrorActionPreference = 'SilentlyContinue'
$Script = $MyInvocation.MyCommand.Path
$Dados  = Join-Path $env:LOCALAPPDATA 'PCSaude'
New-Item -ItemType Directory -Force -Path $Dados | Out-Null
$LogFile  = Join-Path $Dados 'historico.log'
$Resultado = Join-Path $Dados 'ultimo-resultado.txt'
$CfgFile  = Join-Path $Dados 'config.json'

# ------------------------------------------------------------------ utilidades
function Log([string]$t) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm')  $t" | Add-Content -Path $LogFile -Encoding UTF8 }
function IsAdmin { ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) }
function Fmt([double]$b) {
    if ($b -ge 1TB) { '{0:N2} TB' -f ($b / 1TB) } elseif ($b -ge 1GB) { '{0:N1} GB' -f ($b / 1GB) }
    elseif ($b -ge 1MB) { '{0:N0} MB' -f ($b / 1MB) } else { '{0:N0} KB' -f ($b / 1KB) }
}
function Tamanho([string]$p, [string]$filtro = '*') {
    if (-not (Test-Path $p)) { return 0 }
    $s = (Get-ChildItem -Path $p -Filter $filtro -Recurse -Force -File -EA SilentlyContinue | Measure-Object Length -Sum).Sum
    if ($s) { [double]$s } else { 0 }
}
function Ler-Config {
    $c = @{ x = -1; y = -1; limpezaAutoDias = 7; ultimaLimpeza = '2000-01-01'; ocultoAte = '2000-01-01'; podeSairDaTela = $true }
    if (Test-Path $CfgFile) {
        try { (Get-Content $CfgFile -Raw | ConvertFrom-Json).psobject.Properties | ForEach-Object { $c[$_.Name] = $_.Value } } catch {}
    }
    $c
}
function Salvar-Config($c) { ($c | ConvertTo-Json) | Set-Content -Path $CfgFile -Encoding UTF8 }

# ------------------------------------------------------------------ alvos de limpeza (só lixo seguro)
function Get-AlvosLixo {
    $la = $env:LOCALAPPDATA
    @(
        @{ Nome = 'Temporários do usuário';      Caminho = $env:TEMP }
        @{ Nome = 'Temporários do Windows';      Caminho = "$env:windir\Temp"; Admin = $true }
        @{ Nome = 'Downloads do Windows Update'; Caminho = "$env:windir\SoftwareDistribution\Download"; Admin = $true; Servico = $true }
        @{ Nome = 'Relatórios de erro (WER)';    Caminho = "$env:ProgramData\Microsoft\Windows\WER\ReportArchive"; Admin = $true }
        @{ Nome = 'Fila de relatórios de erro';  Caminho = "$env:ProgramData\Microsoft\Windows\WER\ReportQueue"; Admin = $true }
        @{ Nome = 'Otimização de entrega';       Caminho = "$env:windir\ServiceProfiles\NetworkService\AppData\Local\Microsoft\Windows\DeliveryOptimization\Cache"; Admin = $true }
        @{ Nome = 'Cache de miniaturas';         Caminho = "$la\Microsoft\Windows\Explorer"; Filtro = 'thumbcache_*.db' }
        @{ Nome = 'Despejos de travamento';      Caminho = "$la\CrashDumps" }
        @{ Nome = 'Cache de shaders DirectX';    Caminho = "$la\D3DSCache" }
        @{ Nome = 'Cache de shaders AMD';        Caminho = "$la\AMD\DxCache" }
        @{ Nome = 'Cache de shaders NVIDIA';     Caminho = "$la\NVIDIA\DXCache" }
        @{ Nome = 'Cache do pip (Python)';       Caminho = "$la\pip\Cache" }
        @{ Nome = 'Cache do npm';                Caminho = "$la\npm-cache\_cacache" }
        @{ Nome = 'Cache do Chrome';             Caminho = "$la\Google\Chrome\User Data\Default\Cache"; Proc = 'chrome' }
        @{ Nome = 'Cache de código do Chrome';   Caminho = "$la\Google\Chrome\User Data\Default\Code Cache"; Proc = 'chrome' }
        @{ Nome = 'Cache do Edge';               Caminho = "$la\Microsoft\Edge\User Data\Default\Cache"; Proc = 'msedge' }
        @{ Nome = 'Cache de código do Edge';     Caminho = "$la\Microsoft\Edge\User Data\Default\Code Cache"; Proc = 'msedge' }
        @{ Nome = 'Cache do Opera GX';           Caminho = "$la\Opera Software\Opera GX Stable\Cache"; Proc = 'opera' }
        @{ Nome = 'Cache do Firefox';            Caminho = "$la\Mozilla\Firefox\Profiles\*\cache2"; Proc = 'firefox' }
        @{ Nome = 'Cache do Discord';            Caminho = "$env:APPDATA\discord\Cache"; Proc = 'Discord' }
        @{ Nome = 'Cache do Spotify';            Caminho = "$la\Spotify\Data"; Proc = 'Spotify' }
    )
}

function Medir-Lixo {
    $lista = foreach ($a in Get-AlvosLixo) {
        $f = if ($a.Filtro) { $a.Filtro } else { '*' }
        [pscustomobject]@{ Nome = $a.Nome; Bytes = (Tamanho $a.Caminho $f) }
    }
    $lix = 0
    try { (New-Object -ComObject Shell.Application).NameSpace(10).Items() | ForEach-Object { $lix += [double]$_.ExtendedProperty('Size') } } catch {}
    $lista += [pscustomobject]@{ Nome = 'Lixeira'; Bytes = $lix }
    $lista | Sort-Object Bytes -Descending
}

function Limpar([switch]$Profundo) {
    $admin = IsAdmin
    $linhas = @(); $total = 0
    foreach ($a in Get-AlvosLixo) {
        $f = if ($a.Filtro) { $a.Filtro } else { '*' }
        if (-not (Test-Path $a.Caminho)) { continue }
        if ($a.Admin -and -not $admin) { $linhas += "  - $($a.Nome): pulado (use Limpeza profunda)"; continue }
        if ($a.Proc -and (Get-Process -Name $a.Proc -EA SilentlyContinue)) {
            $linhas += "  - $($a.Nome): pulado (feche o $($a.Proc) para limpar)"; continue
        }
        $antes = Tamanho $a.Caminho $f
        if ($a.Servico) { Stop-Service wuauserv, bits -Force -EA SilentlyContinue }
        # apaga só arquivos com mais de 1 hora (não mexe no que programas abertos estão usando agora)
        $limite = (Get-Date).AddHours(-1)
        Get-ChildItem -Path $a.Caminho -Filter $f -Recurse -Force -File -EA SilentlyContinue |
            Where-Object { $_.LastWriteTime -lt $limite } | Remove-Item -Force -EA SilentlyContinue
        Get-ChildItem -Path $a.Caminho -Recurse -Force -Directory -EA SilentlyContinue | Sort-Object { $_.FullName.Length } -Descending |
            Where-Object { -not (Get-ChildItem $_.FullName -Force -EA SilentlyContinue) } | Remove-Item -Force -EA SilentlyContinue
        if ($a.Servico) { Start-Service wuauserv, bits -EA SilentlyContinue }
        $liberado = [math]::Max(0, $antes - (Tamanho $a.Caminho $f))
        $total += $liberado
        if ($liberado -gt 1MB) { $linhas += "  + $($a.Nome): $(Fmt $liberado)" }
    }
    # Lixeira
    $lix = 0
    try { (New-Object -ComObject Shell.Application).NameSpace(10).Items() | ForEach-Object { $lix += [double]$_.ExtendedProperty('Size') } } catch {}
    if ($lix -gt 0) { Clear-RecycleBin -Force -EA SilentlyContinue; $total += $lix; $linhas += "  + Lixeira: $(Fmt $lix)" }
    Clear-DnsClientCache -EA SilentlyContinue; $linhas += '  + Cache de DNS renovado'

    if ($Profundo -and $admin) {
        # Limpeza de Disco do Windows com todas as categorias marcadas
        $vc = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\VolumeCaches'
        Get-ChildItem $vc | ForEach-Object { New-ItemProperty -Path $_.PSPath -Name StateFlags0077 -Value 2 -PropertyType DWord -Force | Out-Null }
        $linhas += '  + Limpeza de Disco do Windows (cleanmgr) executada'
        Start-Process cleanmgr.exe -ArgumentList '/sagerun:77' -Wait -WindowStyle Hidden
        $linhas += '  + Limpeza dos componentes antigos do Windows (DISM)'
        Start-Process dism.exe -ArgumentList '/Online /Cleanup-Image /StartComponentCleanup' -Wait -WindowStyle Hidden
        # CCleaner / BleachBit, se existirem, com as regras que você já salvou neles
        $cc = Achar-Ferramenta (Get-Ferramentas | Where-Object { $_.Nome -eq 'CCleaner' })
        if ($cc) { Start-Process $cc -ArgumentList '/AUTO' -Wait; $linhas += '  + CCleaner /AUTO executado (regras salvas no CCleaner)' }
        $bb = Achar-Ferramenta (Get-Ferramentas | Where-Object { $_.Nome -eq 'BleachBit' })
        if ($bb) {
            $bbc = Join-Path (Split-Path $bb) 'bleachbit_console.exe'
            if (Test-Path $bbc) { Start-Process $bbc -ArgumentList '--preset --clean' -Wait -WindowStyle Hidden; $linhas += '  + BleachBit (preset salvo) executado' }
        }
    }
    $tipo = if ($Profundo) { 'Limpeza profunda' } else { 'Limpeza rápida' }
    $msg = "$tipo concluída: $(Fmt $total) liberados.`r`n" + ($linhas -join "`r`n")
    Log "$tipo - $(Fmt $total) liberados"
    $c = Ler-Config; $c.ultimaLimpeza = (Get-Date).ToString('yyyy-MM-dd HH:mm'); $c.ultimoLiberadoBytes = [int64]$total; Salvar-Config $c
    $msg
}

# ------------------------------------------------------------------ liberar RAM
function Liberar-Ram {
    Add-Type -Namespace PCS -Name Mem -MemberDefinition @'
[DllImport("psapi.dll")] public static extern bool EmptyWorkingSet(System.IntPtr h);
'@ -EA SilentlyContinue
    $antes = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory * 1KB
    $rm = Achar-Ferramenta (Get-Ferramentas | Where-Object { $_.Nome -eq 'RAMMap' })
    $obs = ''
    if ($rm -and (IsAdmin)) { Start-Process $rm -ArgumentList '-Ew' -Wait; Start-Process $rm -ArgumentList '-Et' -Wait; $obs = ' (RAMMap: memória em espera esvaziada)' }
    $n = 0
    foreach ($p in Get-Process) {
        # não mexe no áudio nem no Ableton (evita estalos)
        if ($p.Id -le 4 -or $p.Name -eq 'audiodg' -or $p.Name -like 'Ableton*') { continue }
        try { if ([PCS.Mem]::EmptyWorkingSet($p.Handle)) { $n++ } } catch {}
    }
    Start-Sleep 2
    $depois = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory * 1KB
    $msg = "Memória: $(Fmt $antes) livres antes, $(Fmt $depois) livres agora. $n programas compactados$obs.`r`nIsso alivia na hora; se a RAM enche sempre, a solução de verdade é fechar abas/programas ou ter mais RAM (veja o Relatório)."
    Log "Liberar RAM - de $(Fmt $antes) para $(Fmt $depois) livres"
    $msg
}

# ------------------------------------------------------------------ ferramentas externas integradas
function Get-Ferramentas {
    $pf = $env:ProgramFiles; $px = ${env:ProgramFiles(x86)}; $wl = "$env:LOCALAPPDATA\Microsoft\WinGet\Links"
    @(
        @{ Nome = 'CCleaner'; Id = 'Piriform.CCleaner'; Exe = @("$pf\CCleaner\CCleaner64.exe", "$pf\CCleaner\CCleaner.exe", "$px\CCleaner\CCleaner.exe"); Tipo = 'Limpeza'
           Desc = 'Se estiver instalado, a Limpeza profunda roda ele no modo /AUTO. Não é necessário neste PC: vem com propaganda e telemetria, e o BleachBit faz o mesmo de graça.' }
        @{ Nome = 'BleachBit'; Id = 'BleachBit.BleachBit'; Exe = @("$pf\BleachBit\bleachbit.exe", "$px\BleachBit\bleachbit.exe", "$env:LOCALAPPDATA\BleachBit\bleachbit.exe"); Tipo = 'Limpeza'
           Desc = 'Limpador gratuito e de código aberto, sem propaganda. Marque o que quiser uma vez e a Limpeza profunda repete sozinha.' }
        @{ Nome = 'WizTree'; Id = 'AntibodySoftware.WizTree'; Exe = @("$pf\WizTree\WizTree64.exe", "$pf\WizTree\WizTree.exe"); Tipo = 'Disco'
           Desc = 'Mostra em segundos o que está ocupando espaço em cada disco. Ótimo para liberar o C:.' }
        @{ Nome = 'CrystalDiskInfo'; Id = 'CrystalDewWorld.CrystalDiskInfo'; Exe = @("$pf\CrystalDiskInfo\DiskInfo64.exe", "$px\CrystalDiskInfo\DiskInfo64.exe"); Tipo = 'Disco'
           Desc = 'Saúde S.M.A.R.T. dos discos: temperatura, desgaste e setores ruins. Importante com 3 HDs antigos.' }
        @{ Nome = 'Autoruns'; Id = 'Microsoft.Sysinternals.Autoruns'; Exe = @("$wl\autoruns.exe", "$wl\Autoruns64.exe"); Cmd = 'autoruns'; Tipo = 'Desempenho'
           Desc = 'Da Microsoft. Mostra TUDO que inicia com o Windows, para desligar o que deixa o PC lento.' }
        @{ Nome = 'Process Explorer'; Id = 'Microsoft.Sysinternals.ProcessExplorer'; Exe = @("$wl\procexp64.exe", "$wl\procexp.exe"); Cmd = 'procexp64'; Tipo = 'Desempenho'
           Desc = 'Da Microsoft. Gerenciador de tarefas avançado: descobre qual programa está travando o PC.' }
        @{ Nome = 'RAMMap'; Id = 'Microsoft.Sysinternals.RAMMap'; Exe = @("$wl\RAMMap64.exe", "$wl\RAMMap.exe"); Cmd = 'RAMMap64'; Tipo = 'Desempenho'
           Desc = 'Da Microsoft. Com ele instalado, o botão Liberar RAM também esvazia a memória em espera.' }
        @{ Nome = 'LatencyMon'; Id = 'Resplendence.LatencyMon'; Exe = @("$pf\LatencyMon\LatMon.exe", "$px\LatencyMon\LatMon.exe"); Tipo = 'Áudio'
           Desc = 'Mede se o PC aguenta áudio em tempo real sem estalos e aponta o driver culpado. Essencial para o Ableton.' }
        @{ Nome = 'CPU-Z'; Id = 'CPUID.CPU-Z'; Exe = @("$pf\CPUID\CPU-Z\cpuz.exe", "$pf\CPUID\CPU-Z\cpuz_x64.exe", "$px\CPUID\CPU-Z\cpuz.exe"); Tipo = 'Hardware'
           Desc = 'Lê cada peça a fundo: processador, memória (SPD, timings, XMP), placa-mãe, discos e sensores. O Relatório técnico usa ele.' }
        @{ Nome = 'HWiNFO'; Id = 'REALiX.HWiNFO'; Exe = @("$pf\HWiNFO64\HWiNFO64.exe", "$px\HWiNFO64\HWiNFO64.exe"); Tipo = 'Hardware'
           Desc = 'Temperaturas, voltagens e detalhes de CPU, RAM e placa-mãe. Ajuda a investigar os desligamentos sozinhos.' }
        @{ Nome = 'Malwarebytes'; Id = 'Malwarebytes.Malwarebytes'; Exe = @("$pf\Malwarebytes\Anti-Malware\mbam.exe"); Tipo = 'Segurança'
           Desc = 'Segunda opinião contra vírus e adware (programas indesejados também deixam o PC lento).' }
        @{ Nome = 'O&O ShutUp10++'; Id = 'OO-Software.ShutUp10'; Exe = @("$wl\OOSU10.exe"); Cmd = 'OOSU10'; Tipo = 'Desempenho'
           Desc = 'Desliga telemetria e serviços desnecessários do Windows (use só as opções recomendadas).' }
        @{ Nome = 'Revo Uninstaller'; Id = 'RevoUninstaller.RevoUninstaller'; Exe = @("$pf\VS Revo Group\Revo Uninstaller\RevoUnin.exe"); Tipo = 'Limpeza'
           Desc = 'Desinstala programas e apaga as sobras que eles deixam no disco e no registro.' }
    )
}

$script:CacheUninstall = $null
function Achar-Ferramenta($f) {
    if (-not $f) { return $null }
    foreach ($e in $f.Exe) { if ($e -and (Test-Path $e)) { return $e } }
    if ($f.Cmd) { $g = Get-Command $f.Cmd -EA SilentlyContinue | Select-Object -First 1; if ($g) { return $g.Source } }
    if (-not $script:CacheUninstall) {
        $script:CacheUninstall = @(Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -EA SilentlyContinue |
            Where-Object { $_.DisplayName })
    }
    $r = $script:CacheUninstall | Where-Object { $_.DisplayName -like "*$($f.Nome)*" } | Select-Object -First 1
    if ($r) {
        $leaf = Split-Path $f.Exe[0] -Leaf
        if ($r.InstallLocation) { $c = Join-Path $r.InstallLocation $leaf; if (Test-Path $c) { return $c } }
        if ($r.DisplayIcon) { $c = ($r.DisplayIcon -split ',')[0].Trim('"'); if ($c -like '*.exe' -and (Test-Path $c)) { return $c } }
    }
    $null
}

# ------------------------------------------------------------------ coleta para o relatório
function Coletar {
    $d = [ordered]@{}
    $os = Get-CimInstance Win32_OperatingSystem
    $cs = Get-CimInstance Win32_ComputerSystem
    $d.OS = "$($os.Caption) (build $($os.BuildNumber))"
    $d.Uptime = (Get-Date) - $os.LastBootUpTime
    $d.CPU = Get-CimInstance Win32_Processor | Select-Object -First 1 Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed, LoadPercentage
    $d.Placa = Get-CimInstance Win32_BaseBoard | Select-Object -First 1 Manufacturer, Product
    $d.RamTotal = [double]$cs.TotalPhysicalMemory
    $d.RamLivre = [double]$os.FreePhysicalMemory * 1KB
    $d.Commit = [double]($os.TotalVirtualMemorySize - $os.FreeVirtualMemory) * 1KB
    $d.CommitMax = [double]$os.TotalVirtualMemorySize * 1KB
    $d.Pentes = @(Get-CimInstance Win32_PhysicalMemory | Select-Object BankLabel, DeviceLocator, Capacity, Speed, ConfiguredClockSpeed, Manufacturer, PartNumber, SMBIOSMemoryType)
    $d.RamInstalada = [double](($d.Pentes | Measure-Object Capacity -Sum).Sum)
    $arr = Get-CimInstance Win32_PhysicalMemoryArray | Where-Object { $_.Use -eq 3 } | Select-Object -First 1
    $d.Slots = if ($arr) { [int]$arr.MemoryDevices } else { 0 }
    $d.RamMax = if ($arr -and $arr.MaxCapacityEx) { [double]$arr.MaxCapacityEx * 1KB } elseif ($arr) { [double]$arr.MaxCapacity * 1KB } else { 0 }
    $d.GPU = @(Get-CimInstance Win32_VideoController | Select-Object Name, AdapterRAM, DriverVersion, DriverDate)
    $d.Audio = @(Get-CimInstance Win32_SoundDevice | Select-Object Name, Manufacturer, Status)
    $d.Discos = @(Get-PhysicalDisk | ForEach-Object {
        $rel = $_ | Get-StorageReliabilityCounter -EA SilentlyContinue
        [pscustomobject]@{ Num = [int]$_.DeviceId; Nome = $_.FriendlyName; Tipo = "$($_.MediaType)"; Bus = "$($_.BusType)"; Tamanho = [double]$_.Size; Saude = "$($_.HealthStatus)"
            Temp = $rel.Temperature; Desgaste = $rel.Wear; Horas = $rel.PowerOnHours }
    })
    $d.Volumes = @(Get-Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 'Fixed' -and $_.Size -gt 0 } | Sort-Object DriveLetter | ForEach-Object {
        $disco = $null
        try { $disco = (Get-Partition -DriveLetter $_.DriveLetter | Get-Disk).FriendlyName } catch {}
        [pscustomobject]@{ Letra = "$($_.DriveLetter):"; Rotulo = $_.FileSystemLabel; Tamanho = [double]$_.Size; Livre = [double]$_.SizeRemaining
            Pct = [math]::Round(100 * $_.SizeRemaining / $_.Size); Disco = $disco }
    })
    $d.TopRam = @(Get-Process | Group-Object ProcessName | ForEach-Object {
        [pscustomobject]@{ Nome = $_.Name; Qtd = $_.Count; Bytes = [double](($_.Group | Measure-Object WorkingSet64 -Sum).Sum) } } | Sort-Object Bytes -Descending | Select-Object -First 12)
    $d.Inicializacao = @(Get-CimInstance Win32_StartupCommand | Select-Object Name, Command, Location)
    $d.Plano = (powercfg /getactivescheme) -join ' '
    $d.PagefileAuto = [bool](Get-CimInstance Win32_ComputerSystem).AutomaticManagedPagefile
    # Get-WinEvent do PS 5.1 às vezes lança "índice fora do intervalo" ao formatar um evento quebrado; -EA não segura isso
    function Ler-Eventos([hashtable]$f, [int]$max = 0) {
        try { if ($max) { @(Get-WinEvent -FilterHashtable $f -MaxEvents $max -EA SilentlyContinue) } else { @(Get-WinEvent -FilterHashtable $f -EA SilentlyContinue) } } catch { @() }
    }
    $d.Eventos = @(Ler-Eventos @{ LogName = 'System', 'Application'; Level = 1, 2; StartTime = (Get-Date).AddDays(-3) } 400)
    $d.FaltaMemoria = @(Ler-Eventos @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Resource-Exhaustion-Detector'; StartTime = (Get-Date).AddDays(-14) })
    $d.Desligamentos = @(Ler-Eventos @{ LogName = 'System'; Id = 41; ProviderName = 'Microsoft-Windows-Kernel-Power'; StartTime = (Get-Date).AddDays(-14) })
    $d.Travamentos = @(Ler-Eventos @{ LogName = 'Application'; Id = 1002; StartTime = (Get-Date).AddDays(-14) })
    $d.WHEA = @(Ler-Eventos @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WHEA-Logger'; StartTime = (Get-Date).AddDays(-14) })
    $d.ErrosDisco = @(Ler-Eventos @{ LogName = 'System'; Id = 7, 11, 51, 153; StartTime = (Get-Date).AddDays(-14) } | Where-Object { $_.ProviderName -match 'disk|stor|nvme|iaStor' })
    $d.Lixo = @(Medir-Lixo)
    $d.Ferramentas = @(Get-Ferramentas | ForEach-Object { [pscustomobject]@{ Nome = $_.Nome; Tipo = $_.Tipo; Caminho = (Achar-Ferramenta $_) } })
    $d.Admin = IsAdmin
    $d
}

# ------------------------------------------------------------------ recomendações (o "como melhorar")
function Recomendar($d) {
    $r = New-Object System.Collections.ArrayList
    function Add($nivel, $area, $texto) { [void]$r.Add([pscustomobject]@{ Nivel = $nivel; Area = $area; Texto = $texto }) }
    $ramGB = [math]::Round($d.RamInstalada / 1GB)
    $usoRam = 100 - [math]::Round(100 * $d.RamLivre / $d.RamTotal)
    $nPentes = $d.Pentes.Count
    $tipoRam = switch (($d.Pentes | Select-Object -First 1).SMBIOSMemoryType) { 26 { 'DDR4' } 34 { 'DDR5' } 24 { 'DDR3' } default { 'do mesmo tipo dos atuais' } }
    $velRam = ($d.Pentes | Select-Object -First 1).Speed
    $integrada = -not ($d.GPU | Where-Object { $_.Name -match 'GeForce|RTX|GTX|Radeon RX|Radeon Pro|Arc A|Arc B|Quadro' })
    $reservado = $d.RamInstalada - $d.RamTotal

    # --- Diagnóstico de travamentos
    if ($d.FaltaMemoria.Count -gt 0) {
        $ult = $d.FaltaMemoria[0].TimeCreated.ToString('dd/MM HH:mm')
        Add 'crítico' 'Travamentos' "O Windows registrou $($d.FaltaMemoria.Count) alerta(s) de MEMÓRIA ESGOTADA nos últimos 14 dias (último em $ult). É isso que deixa o PC 'impossível': a RAM acaba e o Windows passa a usar o disco como memória."
    }
    $pctCommit = [math]::Round(100 * $d.Commit / $d.CommitMax)
    if ($pctCommit -ge 85) { Add 'crítico' 'Travamentos' "A memória total comprometida (RAM + arquivo de paginação) está em $pctCommit% ($(Fmt $d.Commit) de $(Fmt $d.CommitMax)). Perto de 100% os programas fecham sozinhos e tudo trava." }
    if (-not $d.PagefileAuto) { Add 'alto' 'Ajustes' 'O arquivo de paginação está com tamanho fixo. Com pouca RAM, deixe no automático (botão "Paginação automática" no painel) para o Windows crescer o arquivo em vez de fechar programas.' }
    if ($d.Desligamentos.Count -gt 0) { Add 'alto' 'Travamentos' "$($d.Desligamentos.Count) desligamento(s) inesperado(s) em 14 dias (Kernel-Power 41), sem erro de hardware registrado. Se não foi queda de energia, suspeite da fonte ou de superaquecimento: confira as temperaturas no HWiNFO e considere um nobreak/estabilizador." }
    if ($d.WHEA.Count -gt 0) { Add 'alto' 'Hardware' "$($d.WHEA.Count) erro(s) de hardware WHEA em 14 dias. Costuma ser RAM instável, overclock/XMP agressivo ou fonte. Teste a RAM (botão Testar RAM)." }
    if ($d.ErrosDisco.Count -gt 0) { Add 'crítico' 'Discos' "$($d.ErrosDisco.Count) erro(s) de disco/controladora em 14 dias. Faça backup do que importa e veja no CrystalDiskInfo qual disco está falhando." }
    if ($d.Travamentos.Count -ge 3) {
        $apps = ($d.Travamentos | ForEach-Object { if ("$($_.Message)" -match '([\w\.\- ]+\.exe)') { $Matches[1] } } | Group-Object | Sort-Object Count -Descending | Select-Object -First 3 | ForEach-Object { "$($_.Name) ($($_.Count)x)" }) -join ', '
        Add 'médio' 'Travamentos' "$($d.Travamentos.Count) programas pararam de responder em 14 dias. Mais frequentes: $apps."
    }

    # --- RAM
    if ($ramGB -lt 12) { Add 'crítico' 'Upgrade: RAM' "Só $ramGB GB de RAM$(if($integrada -and $reservado -gt 256MB){", e o vídeo integrado reserva $(Fmt $reservado) disso"}). Para navegador + IA + Ableton, o mínimo confortável é 16 GB e o ideal 32 GB $tipoRam (3200 MHz se a placa aceitar)." }
    elseif ($ramGB -lt 32) { Add 'médio' 'Upgrade: RAM' "$ramGB GB atende o dia a dia; para Ableton com muitos VSTs e samples, 32 GB $tipoRam dá folga e evita travadas." }
    else { Add 'ok' 'RAM' "$ramGB GB de RAM é bastante. Se trava, o motivo provavelmente não é falta de RAM." }
    if ($nPentes -eq 1) { Add 'alto' 'Upgrade: RAM' "Só 1 pente de memória: está rodando em canal único (single channel). Com vídeo integrado isso pesa muito, porque a GPU usa a RAM como memória de vídeo. Um 2º pente igual (mesma capacidade, $tipoRam$(if($velRam){", $velRam MHz ou mais"})) ativa o dual channel. Melhor ainda: um kit 2x16 GB." }
    if ($d.Slots -gt 0 -and $nPentes -lt $d.Slots) { Add 'info' 'Upgrade: RAM' "A placa-mãe tem $($d.Slots) slots e $nPentes ocupado(s): dá para adicionar memória sem trocar a atual." }
    if ($velRam -and $velRam -le 2400 -and $tipoRam -eq 'DDR4') { Add 'info' 'Upgrade: RAM' "A RAM atual roda a $velRam MHz. Processadores Ryzen ganham bastante com 3000-3200 MHz (ative o perfil XMP/DOCP na BIOS depois de trocar)." }
    if ($usoRam -ge 85) { Add 'alto' 'Agora' "A RAM está $usoRam% ocupada neste momento. Feche abas/programas ou use 'Liberar RAM'." }

    # --- CPU
    $c = $d.CPU; $nome = "$($c.Name)".Trim()
    if ($c.NumberOfLogicalProcessors -le 4) { Add 'médio' 'Upgrade: Processador' "$nome tem $($c.NumberOfCores) núcleos / $($c.NumberOfLogicalProcessors) threads: é o limite para Ableton com muitos plugins. Na mesma placa ($($d.Placa.Manufacturer) $($d.Placa.Product)) costuma dar para subir para um Ryzen 5 5600G (com vídeo) ou 5600 (precisa de placa de vídeo) depois de ATUALIZAR A BIOS. Faça isso depois da RAM." }
    else { Add 'ok' 'Processador' "$nome com $($c.NumberOfCores) núcleos/$($c.NumberOfLogicalProcessors) threads é suficiente; foque em RAM, SSD e ajustes antes de trocar." }

    # --- Discos
    $volSys = $d.Volumes | Where-Object { $_.Letra -eq $env:SystemDrive }
    $discoSys = $d.Discos | Where-Object { $volSys -and $_.Nome -eq $volSys.Disco } | Select-Object -First 1
    if ($discoSys -and $discoSys.Tipo -eq 'HDD') { Add 'crítico' 'Upgrade: SSD' "O Windows está num HD mecânico ($($discoSys.Nome)). Esse é um dos maiores motivos de lentidão. Um SSD de 1 TB é o upgrade de melhor custo-benefício." }
    foreach ($v in $d.Volumes) {
        $rot = if ($v.Rotulo) { "($($v.Rotulo)) " } else { '' }
        if ($v.Pct -lt 12) { Add 'crítico' 'Discos' "Disco $($v.Letra) $($rot)com só $($v.Pct)% livre ($(Fmt $v.Livre)). Abaixo de ~10% o Windows fica lento e atualizações falham. Use a Limpeza e o WizTree, e mova projetos/samples para outro disco." }
        elseif ($v.Pct -lt 20) { Add 'médio' 'Discos' "Disco $($v.Letra) $($rot)com $($v.Pct)% livre ($(Fmt $v.Livre)). Bom manter acima de 20%." }
    }
    foreach ($k in $d.Discos) {
        if ($k.Saude -and $k.Saude -ne 'Healthy') { Add 'crítico' 'Discos' "O disco $($k.Nome) está com saúde '$($k.Saude)'. Faça BACKUP agora e planeje a troca." }
        if ($k.Desgaste -ge 70) { Add 'alto' 'Discos' "O SSD $($k.Nome) já gastou $($k.Desgaste)% da vida útil." }
        if ($k.Temp -ge 55) { Add 'médio' 'Discos' "O disco $($k.Nome) está a $($k.Temp)°C. Melhore a ventilação." }
    }
    $hdds = @($d.Discos | Where-Object { $_.Tipo -eq 'HDD' })
    if ($hdds.Count -gt 0 -and -not ($discoSys -and $discoSys.Tipo -eq 'HDD')) { Add 'info' 'Upgrade: SSD' "Você tem $($hdds.Count) HD(s) mecânico(s) ($(($hdds | ForEach-Object { $_.Nome }) -join ', ')). Para samples e projetos do Ableton, um SSD carrega tudo muito mais rápido; deixe os HDs para backup. HDs antigos: acompanhe a saúde no CrystalDiskInfo." }

    # --- GPU
    $gpus = @($d.GPU | Where-Object { $_.Name -notmatch 'Remote|Virtual|Parsec|Meta' })
    if ($integrada) { Add 'info' 'Upgrade: Placa de vídeo' "Só vídeo integrado ($(($gpus | ForEach-Object { $_.Name }) -join ', ')). Para navegar e para o Ableton isso basta; placa dedicada só vale para jogos (Roblox/Riot rodam melhor), vídeo ou IA local. O dual channel de RAM já melhora bastante o vídeo integrado." }
    foreach ($g in $gpus) {
        if ($g.DriverDate -and $g.DriverDate -lt (Get-Date).AddMonths(-12)) { Add 'médio' 'Drivers' "O driver de vídeo $($g.Name) é de $($g.DriverDate.ToString('MM/yyyy')). Atualize pelo site da AMD/NVIDIA/Intel (o da AMD atualiza também o chipset)." }
    }

    # --- Áudio
    $nomesAudio = ($d.Audio | ForEach-Object { $_.Name }) -join ', '
    $temInterface = @($d.Audio | Where-Object { $_.Name -match 'Focusrite|Scarlett|Behringer|UMC|Steinberg|UR\d|Audient|MOTU|PreSonus|Universal Audio|Volt|Arturia|Komplete Audio|RME|SSL|M-Audio|Roland|Yamaha|Tascam' })
    if ($temInterface.Count -eq 0) {
        Add 'médio' 'Upgrade: Áudio' "Não achei interface de áudio com driver ASIO próprio (achei: $nomesAudio). Uma interface USB como Focusrite Scarlett Solo, Behringer UMC22/UMC202HD ou Audient EVO 4 dá latência baixa e acaba com estalos, coisa que o chip on-board + ASIO4ALL não faz bem."
    } else { Add 'ok' 'Áudio' "Interface de áudio encontrada: $(($temInterface | ForEach-Object { $_.Name }) -join ', ')." }
    Add 'info' 'Áudio' 'Rode o LatencyMon por 5 minutos com o PC em uso normal: se ficar vermelho, ele aponta o driver que causa estalos (comum: Wi-Fi, rede, vídeo, ACPI).'
    if ($d.Plano -notmatch 'Alto desempenho|High performance|Desempenho M|Ultimate') { Add 'médio' 'Ajustes' "O plano de energia ativo é: $(($d.Plano -split '\(')[-1].Trim(' )')). Para áudio sem estalos, use 'Alto desempenho' (botão no painel)." }

    # --- Inicialização e uso
    $nIni = $d.Inicializacao.Count
    if ($nIni -gt 10) {
        $dispensaveis = ($d.Inicializacao | Where-Object { $_.Name -match 'Roblox|Riot|Vanguard|Edge|Gemini|OneDrive|Adobe|Steam|Epic|Discord|Spotify|Teams|Skype' } | ForEach-Object { $_.Name } | Select-Object -Unique) -join ', '
        Add 'médio' 'Ajustes' "$nIni programas iniciam junto com o Windows e cada um come RAM. $(if($dispensaveis){"Candidatos a desligar: $dispensaveis. "})Use o botão 'Apps na inicialização' ou o Autoruns."
    }
    if ($d.Uptime.TotalDays -gt 5) { Add 'médio' 'Ajustes' "O PC está ligado há $([int]$d.Uptime.TotalDays) dias sem reiniciar. Reiniciar limpa memória presa e aplica atualizações." }
    $pesados = @($d.TopRam | Where-Object { $_.Nome -match 'chrome|msedge|firefox|opera|brave|claude|chatgpt|codex|powershell|node' -and $_.Bytes -gt 500MB })
    if ($pesados.Count) { Add 'médio' 'Uso de RAM' "Quem mais come RAM agora: $(($pesados | ForEach-Object { "$($_.Nome) $(Fmt $_.Bytes) em $($_.Qtd) processo(s)" }) -join '; '). Feche janelas de IA/terminal que não está usando e ative 'Economia de memória' no navegador (chrome://settings/performance)." }
    $lixoTotal = ($d.Lixo | Measure-Object Bytes -Sum).Sum
    if ($lixoTotal -gt 1GB) { Add 'info' 'Limpeza' "Há $(Fmt $lixoTotal) de arquivos temporários/cache que podem ser apagados com segurança." }
    $r
}

# ------------------------------------------------------------------ relatório HTML
function Html([string]$s) { [System.Net.WebUtility]::HtmlEncode("$s") }
function Gerar-Relatorio {
    $d = Coletar
    $rec = Recomendar $d
    $arq = Join-Path $Dados ("relatorio-{0}.html" -f (Get-Date -Format 'yyyy-MM-dd_HHmm'))
    $ordem = @{ 'crítico' = 0; 'alto' = 1; 'médio' = 2; 'info' = 3; 'ok' = 4 }
    $cores = @{ 'crítico' = '#ff5c5c'; 'alto' = '#ff9f43'; 'médio' = '#f5d547'; 'info' = '#5ab0ff'; 'ok' = '#3ddc84' }
    $nota = 100
    foreach ($x in $rec) { $nota -= switch ($x.Nivel) { 'crítico' { 15 } 'alto' { 8 } 'médio' { 3 } default { 0 } } }
    $nota = [math]::Max(5, $nota)
    $corNota = if ($nota -ge 80) { '#3ddc84' } elseif ($nota -ge 55) { '#f5d547' } else { '#ff5c5c' }
    $sb = New-Object System.Text.StringBuilder
    function W($t) { [void]$sb.AppendLine($t) }
    W '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>PC Saúde — Relatório</title><style>'
    W 'body{font-family:Segoe UI,Arial,sans-serif;background:#0f1218;color:#e6e9ef;padding:28px;max-width:1100px;margin:auto}h1{margin:0 0 4px}h2{margin-top:34px;border-bottom:1px solid #2a3040;padding-bottom:6px}.sub{color:#8a93a6}'
    W '.nota{display:inline-flex;align-items:center;justify-content:center;width:110px;height:110px;border-radius:50%;font-size:38px;font-weight:700;border:6px solid;float:right}'
    W '.rec{background:#171c26;border-left:6px solid;border-radius:6px;padding:10px 14px;margin:8px 0;line-height:1.45}.rec b{display:inline-block;min-width:170px}'
    W 'table{border-collapse:collapse;width:100%;margin:8px 0}td,th{padding:6px 10px;border-bottom:1px solid #222838;text-align:left;font-size:14px}th{color:#8a93a6;font-weight:600}'
    W '.bar{background:#222838;border-radius:4px;height:12px;width:220px;display:inline-block;vertical-align:middle;overflow:hidden}.bar i{display:block;height:100%}.cards{display:flex;flex-wrap:wrap;gap:12px}.card{background:#171c26;border-radius:8px;padding:12px 16px;min-width:200px;flex:1}.card small{color:#8a93a6;display:block}.card div{font-size:18px;margin-top:4px}'
    W '</style></head><body>'
    W "<div class='nota' style='border-color:$corNota;color:$corNota'>$nota</div>"
    W "<h1>Saúde do PC — $(Html $env:COMPUTERNAME)</h1><div class='sub'>$(Get-Date -Format 'dd/MM/yyyy HH:mm') · $(Html $d.OS) · ligado há $([int]$d.Uptime.TotalDays)d $($d.Uptime.Hours)h$(if(-not $d.Admin){' · rodou sem admin (temperatura e desgaste dos discos podem faltar)'})</div>"
    $c = $d.CPU
    W "<div class='cards' style='margin-top:20px;clear:both'>"
    W "<div class='card'><small>Processador</small><div>$(Html "$($c.Name)".Trim())</div><small>$($c.NumberOfCores) núcleos / $($c.NumberOfLogicalProcessors) threads · uso agora $($c.LoadPercentage)%</small></div>"
    W "<div class='card'><small>Memória RAM</small><div>$(Fmt $d.RamInstalada)</div><small>$($d.Pentes.Count) pente(s) de $($d.Slots) slot(s) · $(Fmt $d.RamTotal) utilizável · $(Fmt $d.RamLivre) livre agora</small></div>"
    W "<div class='card'><small>Placa de vídeo</small><div>$(Html (($d.GPU | ForEach-Object { $_.Name }) -join ' + '))</div></div>"
    W "<div class='card'><small>Placa-mãe</small><div>$(Html "$($d.Placa.Manufacturer) $($d.Placa.Product)")</div></div>"
    W '</div>'

    W '<h2>O que fazer (do mais urgente ao menos)</h2>'
    foreach ($x in ($rec | Sort-Object { $ordem[$_.Nivel] })) {
        W "<div class='rec' style='border-color:$($cores[$x.Nivel])'><b style='color:$($cores[$x.Nivel])'>$(Html $x.Area)</b> $(Html $x.Texto)</div>"
    }

    W '<h2>Discos</h2><table><tr><th>Unidade</th><th>Disco físico</th><th>Uso</th><th>Livre</th><th>Total</th></tr>'
    foreach ($v in $d.Volumes) {
        $u = [math]::Round(100 - $v.Pct); $cor = if ($v.Pct -lt 12) { '#ff5c5c' } elseif ($v.Pct -lt 20) { '#f5d547' } else { '#3ddc84' }
        W "<tr><td>$($v.Letra) $(Html $v.Rotulo)</td><td>$(Html $v.Disco)</td><td><span class='bar'><i style='width:$u%;background:$cor'></i></span> $u%</td><td>$(Fmt $v.Livre) ($($v.Pct)%)</td><td>$(Fmt $v.Tamanho)</td></tr>"
    }
    W '</table><table><tr><th>Disco físico</th><th>Tipo</th><th>Conexão</th><th>Tamanho</th><th>Saúde</th><th>Temp.</th><th>Desgaste</th><th>Horas ligado</th></tr>'
    foreach ($k in $d.Discos) {
        $tt = if ($k.Temp) { "$($k.Temp)°C" } else { '—' }; $dd = if ($null -ne $k.Desgaste) { "$($k.Desgaste)%" } else { '—' }; $hh = if ($k.Horas) { $k.Horas } else { '—' }
        W "<tr><td>$(Html $k.Nome)</td><td>$($k.Tipo)</td><td>$($k.Bus)</td><td>$(Fmt $k.Tamanho)</td><td>$($k.Saude)</td><td>$tt</td><td>$dd</td><td>$hh</td></tr>"
    }
    W '</table>'

    W '<h2>Memória</h2><table><tr><th>Slot</th><th>Capacidade</th><th>Velocidade</th><th>Fabricante / modelo</th></tr>'
    foreach ($p in $d.Pentes) { W "<tr><td>$(Html "$($p.DeviceLocator) $($p.BankLabel)")</td><td>$(Fmt $p.Capacity)</td><td>$($p.ConfiguredClockSpeed) / $($p.Speed) MHz</td><td>$(Html "$($p.Manufacturer) $($p.PartNumber)".Trim())</td></tr>" }
    W "</table><div class='sub'>Memória comprometida (RAM + paginação): $(Fmt $d.Commit) de $(Fmt $d.CommitMax) · Paginação automática: $(if($d.PagefileAuto){'sim'}else{'não'})</div>"
    W '<table><tr><th>Programa que mais usa RAM agora</th><th>Processos</th><th>Memória</th></tr>'
    foreach ($t in $d.TopRam) { W "<tr><td>$(Html $t.Nome)</td><td>$($t.Qtd)</td><td>$(Fmt $t.Bytes)</td></tr>" }
    W '</table>'

    W '<h2>Áudio</h2><table><tr><th>Dispositivo</th><th>Fabricante</th><th>Status</th></tr>'
    foreach ($a in $d.Audio) { W "<tr><td>$(Html $a.Name)</td><td>$(Html $a.Manufacturer)</td><td>$($a.Status)</td></tr>" }
    W "</table><div class='sub'>Plano de energia: $(Html (($d.Plano -split '\(')[-1].Trim(' )')))</div>"

    W '<h2>Lixo que pode ser limpo</h2><table><tr><th>Local</th><th>Tamanho</th></tr>'
    foreach ($l in ($d.Lixo | Where-Object { $_.Bytes -gt 1MB })) { W "<tr><td>$(Html $l.Nome)</td><td>$(Fmt $l.Bytes)</td></tr>" }
    W '</table>'

    W '<h2>Programas de limpeza e diagnóstico</h2><table><tr><th>Programa</th><th>Área</th><th>Situação</th></tr>'
    foreach ($f in $d.Ferramentas) {
        $st = if ($f.Caminho) { '<span style="color:#3ddc84">instalado</span>' } else { '<span style="color:#8a93a6">não instalado (instale pelo painel)</span>' }
        W "<tr><td>$(Html $f.Nome)</td><td>$($f.Tipo)</td><td>$st</td></tr>"
    }
    W '</table>'

    W "<h2>Inicia com o Windows ($($d.Inicializacao.Count))</h2><table><tr><th>Nome</th><th>Comando</th></tr>"
    foreach ($s in $d.Inicializacao) { W "<tr><td>$(Html $s.Name)</td><td style='font-size:12px;color:#8a93a6'>$(Html $s.Command)</td></tr>" }
    W '</table>'

    W '<h2>Erros dos últimos 3 dias (resumo)</h2><table><tr><th>Origem</th><th>ID</th><th>Vezes</th><th>Último</th><th>Exemplo</th></tr>'
    foreach ($g in ($d.Eventos | Group-Object ProviderName, Id | Sort-Object Count -Descending | Select-Object -First 15)) {
        $e = $g.Group[0]; $m = "$($e.Message)"; if ($m.Length -gt 180) { $m = $m.Substring(0, 180) + '…' }
        W "<tr><td>$(Html $e.ProviderName)</td><td>$($e.Id)</td><td>$($g.Count)</td><td>$($e.TimeCreated.ToString('dd/MM HH:mm'))</td><td style='font-size:12px;color:#8a93a6'>$(Html $m)</td></tr>"
    }
    W '</table><p class="sub">Gerado pelo PC Saúde. Para o diagnóstico oficial do Windows, use o botão "Diagnóstico do Windows" no painel (perfmon /report).</p></body></html>'
    [IO.File]::WriteAllText($arq, $sb.ToString(), (New-Object System.Text.UTF8Encoding($true)))
    @{ nota = $nota; quando = (Get-Date).ToString('yyyy-MM-dd HH:mm'); arquivo = $arq; criticos = @($rec | Where-Object { $_.Nivel -eq 'crítico' }).Count } | ConvertTo-Json |
        Set-Content (Join-Path $Dados 'ultimo-relatorio.json') -Encoding UTF8
    Log "Relatório gerado - nota $nota"
    $arq
}

# ------------------------------------------------------------------ checagem leve (automática)
function Checar-Alertas {
    $al = @()
    foreach ($v in (Get-Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 'Fixed' -and $_.Size -gt 0 })) {
        $pct = [math]::Round(100 * $v.SizeRemaining / $v.Size)
        if ($pct -lt 10) { $al += "Disco $($v.DriveLetter): só $pct% livre" }
    }
    foreach ($k in (Get-PhysicalDisk)) { if ("$($k.HealthStatus)" -ne 'Healthy') { $al += "Disco $($k.FriendlyName): saúde $($k.HealthStatus)" } }
    $os = Get-CimInstance Win32_OperatingSystem
    $pc = [math]::Round(100 * (1 - $os.FreeVirtualMemory / $os.TotalVirtualMemorySize))
    if ($pc -ge 90) { $al += "Memória total quase no limite ($pc%): feche programas" }
    $fm = Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Resource-Exhaustion-Detector'; StartTime = (Get-Date).AddHours(-24) } -MaxEvents 1 -EA SilentlyContinue
    if ($fm) { $al += "Memória esgotou nas últimas 24h ($($fm.TimeCreated.ToString('HH:mm')))" }
    $al
}

# ================================================================== relatório técnico (CPU-Z + Windows)
# O CPU-Z é chamado pela linha de comando dele mesmo (-txt=arquivo: gera o relatório sem abrir janela).
# Nada do código do CPU-Z é copiado: só lemos o TXT que ele exporta.
function Achar-CpuZ { Achar-Ferramenta (Get-Ferramentas | Where-Object { $_.Nome -eq 'CPU-Z' }) }

function Rodar-CpuZ {
    $exe = Achar-CpuZ
    if (-not $exe) { return $null }
    $x64 = Join-Path (Split-Path $exe) 'cpuz_x64.exe'   # versões antigas trazem o x64 separado
    if ([Environment]::Is64BitOperatingSystem -and (Test-Path $x64)) { $exe = $x64 }
    $base = Join-Path $Dados 'cpuz-report'
    Remove-Item "$base.txt" -Force -EA SilentlyContinue
    $arg = if ($base -match ' ') { "-txt=`"$base`"" } else { "-txt=$base" }
    $p = $null
    try { $p = Start-Process $exe -ArgumentList $arg -WindowStyle Hidden -PassThru -ErrorAction Stop } catch { return @{ Exe = $exe; Erro = "Não consegui abrir o CPU-Z: $($_.Exception.Message)" } }
    if (-not $p.WaitForExit(120000)) { try { $p.Kill() } catch {}; return @{ Exe = $exe; Erro = 'O CPU-Z passou de 120 s e foi encerrado.' } }
    if (-not (Test-Path "$base.txt")) { return @{ Exe = $exe; Erro = 'O CPU-Z terminou mas não gerou o arquivo de texto (precisa de administrador).' } }
    @{ Exe = $exe; Arquivo = "$base.txt"; Texto = [IO.File]::ReadAllText("$base.txt", [Text.Encoding]::Default) }
}

# divide o TXT nas seções (título seguido de uma linha de traços)
function Ler-CpuZ([string]$texto) {
    $linhas = $texto -split "`r?`n"
    $sec = [ordered]@{}; $atual = 'Início'; $sec[$atual] = New-Object System.Collections.ArrayList
    for ($i = 0; $i -lt $linhas.Count; $i++) {
        if ($i + 1 -lt $linhas.Count -and $linhas[$i + 1] -match '^-{20,}\s*$' -and $linhas[$i].Trim()) {
            $atual = $linhas[$i].Trim(); if (-not $sec.Contains($atual)) { $sec[$atual] = New-Object System.Collections.ArrayList }
            $i++; continue
        }
        [void]$sec[$atual].Add($linhas[$i])
    }
    $sec
}
function Pares-CpuZ($linhas) {
    foreach ($l in $linhas) {
        if ($l -match '^\t*([^\t]+?)\t+(\S.*?)\s*$') {
            $k = $Matches[1].Trim(); $v = $Matches[2].Trim()
            if ($v -match '^([0-9A-F]{2}\s+){6,}' -or $k -match '^[0-9A-F]{2,3}$') { continue }   # despejos hexadecimais
            [pscustomobject]@{ Chave = $k; Valor = $v }
        }
    }
}
function CZ($pares, [string]$chave) { $x = $pares | Where-Object { $_.Chave -eq $chave } | Select-Object -First 1; if ($x) { $x.Valor } else { '' } }
function Blocos-CpuZ($linhas, [string]$inicio) {
    $bl = New-Object System.Collections.ArrayList; $cur = $null
    foreach ($l in $linhas) {
        if ($l -match $inicio) { if ($null -ne $cur) { [void]$bl.Add($cur) }; $cur = New-Object System.Collections.ArrayList }
        if ($null -ne $cur) { [void]$cur.Add($l) }
    }
    if ($null -ne $cur) { [void]$bl.Add($cur) }
    # cada bloco vai embrulhado num objeto: assim um bloco sozinho não é desmontado em linhas pelo @()
    foreach ($b in $bl) { [pscustomobject]@{ L = [string[]]$b.ToArray() } }
}

$NomesSmart = @{ 1 = 'Erros de leitura (taxa)'; 3 = 'Tempo para girar'; 4 = 'Vezes que girou'; 5 = 'Setores realocados (defeitos já trocados)'; 7 = 'Erros de posicionamento'
    9 = 'Horas ligado'; 10 = 'Tentativas de girar'; 12 = 'Vezes ligado'; 160 = 'Setores incorrigíveis (SSD)'; 161 = 'Blocos reserva válidos'; 163 = 'Blocos ruins de fábrica'
    164 = 'Apagamentos totais'; 165 = 'Apagamentos máximos'; 166 = 'Apagamentos mínimos'; 167 = 'Apagamentos médios'; 168 = 'Limite de apagamentos'; 169 = 'Vida restante (SSD)'
    148 = 'Contagem de leituras'; 149 = 'Contagem de escritas'; 150 = 'Ciclos internos'; 151 = 'Ciclos internos 2'; 159 = 'Erros de dados'
    177 = 'Desgaste (SSD)'; 181 = 'Falhas de programação'; 182 = 'Falhas de apagamento'; 183 = 'Rebaixamentos de velocidade SATA'; 184 = 'Erros ponta a ponta'
    187 = 'Erros incorrigíveis relatados'; 188 = 'Comandos que expiraram'; 189 = 'Escritas com cabeça alta'; 190 = 'Temperatura do ar'; 191 = 'Choques/vibração'
    192 = 'Desligamentos bruscos'; 193 = 'Ciclos de carga do braço'; 194 = 'Temperatura'; 195 = 'Correções de erro (ECC)'; 196 = 'Eventos de realocação'
    197 = 'Setores pendentes (instáveis)'; 198 = 'Setores incorrigíveis'; 199 = 'Erros de cabo/conexão (CRC)'; 200 = 'Erros de escrita'; 202 = 'Erros de marca de dados'
    223 = 'Tentativas de recalibrar'; 231 = 'Vida restante (SSD)'; 232 = 'Reserva disponível (SSD)'; 233 = 'Desgaste da memória'; 241 = 'Total escrito'; 242 = 'Total lido'; 245 = 'Vida restante (SSD)' }

# atributos S.M.A.R.T. a partir do bloco hexadecimal que o CPU-Z exporta (entradas de 12 bytes a partir do byte 2)
function Ler-Smart($linhas) {
    $bytes = New-Object System.Collections.Generic.List[int]; $dentro = $false
    foreach ($l in $linhas) {
        if ($l -match '^\s*Smart\s*$') { $dentro = $true; continue }
        if (-not $dentro) { continue }
        if ($l -match '^\s+00 01 02') { continue }
        if ($l -match '^\s+(\d{3})\s+((?:[0-9A-F]{2}\s*)+)$') { foreach ($h in ($Matches[2].Trim() -split '\s+')) { $bytes.Add([Convert]::ToInt32($h, 16)) }; continue }
        if ($l.Trim()) { break }
    }
    $lst = @()
    for ($o = 2; $o + 12 -le [math]::Min($bytes.Count, 362); $o += 12) {
        $id = $bytes[$o]; if ($id -eq 0) { continue }
        [double]$raw = 0; for ($k = 5; $k -ge 0; $k--) { $raw = $raw * 256 + $bytes[$o + 5 + $k] }
        $nome = if ($NomesSmart.ContainsKey($id)) { $NomesSmart[$id] } else { 'Atributo do fabricante' }
        $lst += [pscustomobject]@{ Id = $id; Hex = ('{0:X2}' -f $id); Nome = $nome; Atual = $bytes[$o + 3]; Pior = $bytes[$o + 4]; Bruto = $raw; Byte0 = $bytes[$o + 5] }
    }
    $lst
}
function Smart($attrs, [int]$id) { $a = $attrs | Where-Object { $_.Id -eq $id } | Select-Object -First 1; $a }

function Decodificar($arr) { -join ($arr | Where-Object { $_ } | ForEach-Object { [char]$_ }) }

function Coletar-Tecnico {
    $x = [ordered]@{}
    $x.Proc = Get-CimInstance Win32_Processor | Select-Object -First 1
    $x.Cache = @(Get-CimInstance Win32_CacheMemory)
    $x.Placa = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
    $x.Bios = Get-CimInstance Win32_BIOS | Select-Object -First 1
    $x.Monitores = @(Get-CimInstance -Namespace root\wmi WmiMonitorID -EA SilentlyContinue | ForEach-Object {
        [pscustomobject]@{ Nome = (Decodificar $_.UserFriendlyName); Fabricante = (Decodificar $_.ManufacturerName); Codigo = (Decodificar $_.ProductCodeID); Ano = $_.YearOfManufacture; Semana = $_.WeekOfManufacture } })
    $x.Tela = Get-CimInstance Win32_VideoController | Where-Object { $_.CurrentHorizontalResolution } | Select-Object -First 1
    $x.Rede = @(Get-NetAdapter -Physical -EA SilentlyContinue | Select-Object Name, InterfaceDescription, Status, LinkSpeed, MediaType, DriverVersionString, DriverDate, DriverProvider)
    $x.Usb = @(Get-CimInstance Win32_USBController | Select-Object Name, Manufacturer, Status)
    $x.AudioPnp = @(Get-CimInstance Win32_SoundDevice | Select-Object Name, Manufacturer, Status, PNPDeviceID)
    $x.Bateria = @(Get-CimInstance Win32_Battery -EA SilentlyContinue)
    $x.Termica = @()
    try { $x.Termica = @(Get-CimInstance -Namespace root\wmi MSAcpi_ThermalZoneTemperature -EA Stop | ForEach-Object { [pscustomobject]@{ Zona = $_.InstanceName; C = [math]::Round($_.CurrentTemperature / 10 - 273.15, 1) } }) } catch {}
    $x
}

# ---- cartões (uma fonte só: a aba Simples e o pc-saude.json saem daqui)
$RankEstado = @{ 'bom' = 0; 'atencao' = 1; 'trocar' = 2 }
function Nova-Aval { @{ e = 'bom'; m = (New-Object System.Collections.ArrayList) } }
function Sobe($av, [string]$nivel, [string]$texto) { if ($RankEstado[$nivel] -gt $RankEstado[$av.e]) { $av.e = $nivel }; [void]$av.m.Add($texto) }
function AddT($t, [string]$k, $v) { $s = "$v".Trim(); if ($s -and $s -ne 'n.a.') { $t[$k] = $s } }
function Peca($tipo, $modelo, $oQueE, $funcao, $av, [string]$okTexto, [string[]]$cuidar, $tecnico) {
    $motivo = if ($av.m.Count) { ($av.m -join ' ') } else { $okTexto }
    [ordered]@{ tipo = $tipo; modelo = "$modelo".Trim(); oQueE = $oQueE; funcaoNoUso = $funcao; estado = $av.e; motivo = $motivo; comoCuidar = [object[]]$cuidar; tecnico = $tecnico }
}
function Num([string]$s) { if ($s -match '([\d]+(?:\.\d+)?)') { [double]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture) } else { 0 } }

function Montar-Pecas($d, $x, $sec, $discosInfo) {
    $pecas = New-Object System.Collections.ArrayList
    $pp = @(if ($sec) { @(Pares-CpuZ $sec['Processors Information']) } else { @() })
    $ch = @(if ($sec) { @(Pares-CpuZ $sec['Chipset']) } else { @() })
    $dmi = @(if ($sec) { @(Pares-CpuZ $sec['DMI']) } else { @() })
    $sw = @(if ($sec) { @(Pares-CpuZ $sec['Software']) } else { @() })
    $hw = @(if ($sec) { @(Pares-CpuZ $sec['Hardware Monitors']) } else { @() })

    # --- Processador
    $p = $x.Proc
    $nome = (CZ $pp 'Specification'); if (-not $nome) { $nome = "$($p.Name)".Trim() }
    $nuc = [int]$p.NumberOfCores; $thr = [int]$p.NumberOfLogicalProcessors
    $ghz = '{0:N1}' -f ($p.MaxClockSpeed / 1000)
    $tempCpu = 0; $tc = CZ $pp 'Temperature 0'; if ($tc -match '(\d+)\s*degC') { $tempCpu = [int]$Matches[1] }
    $soquete = CZ $pp 'Package'
    $av = Nova-Aval
    if ($thr -le 4) { Sobe $av 'atencao' "Tem $nuc núcleos e $thr threads: dá conta do dia a dia, mas é o gargalo quando o Ableton tem muitos plugins ou quando roda IA." }
    if ($tempCpu -ge 85) { Sobe $av 'trocar' "Está muito quente: $tempCpu °C no momento do relatório. Limpe o cooler e troque a pasta térmica." }
    elseif ($tempCpu -ge 75) { Sobe $av 'atencao' "Está a $tempCpu °C no momento do relatório; o ideal em uso leve é abaixo de 70 °C." }
    $cuid = @('Limpe a poeira do cooler a cada 6 meses e troque a pasta térmica a cada 2-3 anos.', 'Para produzir música, use o plano de energia "Alto desempenho" (botão no painel).')
    if ($soquete -match 'AM4' -and $thr -le 4) { $cuid += 'Upgrade na mesma placa: Ryzen 5 5600G (6 núcleos/12 threads, com vídeo), depois de atualizar a BIOS. Faça isso depois da RAM.' }
    $t = [ordered]@{}
    AddT $t 'Nome' (CZ $pp 'Name'); AddT $t 'Especificação' $nome; AddT $t 'Nome-código' (CZ $pp 'Codename'); AddT $t 'Soquete' $soquete
    AddT $t 'Tecnologia' (CZ $pp 'Technology'); AddT $t 'TDP' (CZ $pp 'TDP Limit'); AddT $t 'Temperatura máx. (Tjmax)' (CZ $pp 'Tjmax')
    AddT $t 'Núcleos / threads' "$nuc / $thr"; AddT $t 'Clock máximo (Windows)' "$($p.MaxClockSpeed) MHz"; AddT $t 'Clock agora (CPU-Z)' (CZ $pp 'Core Speed')
    AddT $t 'Multiplicador x barramento' (CZ $pp 'Multiplier x Bus Speed'); AddT $t 'Instruções' (CZ $pp 'Instructions sets')
    AddT $t 'Cache L1 dados' (CZ $pp 'L1 Data cache'); AddT $t 'Cache L1 instruções' (CZ $pp 'L1 Instruction cache'); AddT $t 'Cache L2' (CZ $pp 'L2 cache'); AddT $t 'Cache L3' (CZ $pp 'L3 cache')
    if (-not $t.Contains('Cache L2') -and $p.L2CacheSize) { AddT $t 'Cache L2' "$($p.L2CacheSize) KB" }; if (-not $t.Contains('Cache L3') -and $p.L3CacheSize) { AddT $t 'Cache L3' "$($p.L3CacheSize) KB" }
    AddT $t 'Stepping' (CZ $pp 'Core Stepping'); AddT $t 'Microcódigo' (CZ $pp 'Microcode Revision'); if ($tempCpu) { AddT $t 'Temperatura agora' "$tempCpu °C" }
    AddT $t 'Virtualização na BIOS' $(if ($p.VirtualizationFirmwareEnabled) { 'ligada' } else { 'desligada' })
    [void]$pecas.Add((Peca 'cpu' $nome 'É o cérebro do computador, como o cozinheiro de um restaurante: recebe cada pedido (programa) e prepara tudo. Cada núcleo é um cozinheiro; mais núcleos, mais pratos ao mesmo tempo.' `
        "Tudo passa por ele: abrir páginas, cada plugin (VST) do Ableton tocando em tempo real, IA e jogos. Este tem $nuc núcleos/$thr threads a até $ghz GHz." `
        $av 'Dá conta do seu uso sem aperto e está numa temperatura boa.' $cuid $t))

    # --- Memória RAM
    $ramGB = [math]::Round($d.RamInstalada / 1GB); $nP = $d.Pentes.Count
    $tipoRam = CZ $ch 'Memory Type'; if (-not $tipoRam) { $tipoRam = switch (($d.Pentes | Select-Object -First 1).SMBIOSMemoryType) { 26 { 'DDR4' } 34 { 'DDR5' } 24 { 'DDR3' } default { '' } } }
    $canais = CZ $ch 'Channels'
    $freqReal = [math]::Round((Num (CZ $ch 'Memory Frequency')) * 2); if (-not $freqReal) { $freqReal = ($d.Pentes | Select-Object -First 1).ConfiguredClockSpeed }
    $spdObj = @(if ($sec) { @(Blocos-CpuZ $sec['Memory SPD'] '^DIMM #' | Where-Object { -not ($_.L -match 'SPD registers') }) } else { @() })
    $xmp = 0; foreach ($b in $spdObj) { $pr = @(Pares-CpuZ $b.L); $xp = CZ $pr 'XMP profile'; if ($xp -match '(\d{4})') { $xmp = [math]::Max($xmp, [int]$Matches[1]) } }
    $pente = $d.Pentes | Select-Object -First 1
    $marca = if ($spdObj.Count) { $pr0 = @(Pares-CpuZ $spdObj[0].L); "$((CZ $pr0 'Module Manufacturer(ID)') -replace '\s*\(0x[0-9A-F]+\)','') $(CZ $pr0 'Part number')".Trim() } else { "$($pente.Manufacturer) $($pente.PartNumber)".Trim() }
    $av = Nova-Aval
    if ($ramGB -lt 12) { Sobe $av 'trocar' "Só $ramGB GB: o navegador, a IA e o Ableton disputam a mesma mesa pequena e o Windows passa a usar o disco como memória (fica tudo lento)." }
    elseif ($ramGB -lt 16) { Sobe $av 'atencao' "$ramGB GB é o mínimo; com Ableton e navegador juntos ainda aperta." }
    if ($nP -eq 1 -or $canais -match '^1 x') { Sobe $av $(if ($ramGB -lt 12) { 'trocar' } else { 'atencao' }) 'Está com 1 pente só (canal único): a memória trabalha com metade da largura e o vídeo integrado sofre junto.' }
    if ($xmp -and $freqReal -and $xmp -gt $freqReal + 100) { Sobe $av 'atencao' "O pente aceita $xmp MHz (perfil XMP), mas está rodando a $freqReal MHz porque o XMP está desligado na BIOS." }
    if ($d.FaltaMemoria.Count) { Sobe $av 'trocar' "O Windows avisou $($d.FaltaMemoria.Count) vez(es) em 14 dias que a memória acabou." }
    $cuid = @("Compre um kit 2x8 GB ou 2x16 GB $tipoRam 3200 MHz (2 pentes iguais) para ligar o dual channel; os $($d.Slots) slots da placa permitem.", 'Depois de instalar, ative o perfil XMP/DOCP na BIOS e rode o "Testar RAM" do painel.', 'No dia a dia, feche abas e janelas de IA que não estiver usando (ou use "Liberar RAM").')
    $t = [ordered]@{}
    AddT $t 'Total instalado' (Fmt $d.RamInstalada); AddT $t 'Utilizável pelo Windows' (Fmt $d.RamTotal); AddT $t 'Tipo' $tipoRam; AddT $t 'Pentes / slots' "$nP / $($d.Slots)"
    AddT $t 'Canais' $canais; AddT $t 'Frequência efetiva' "$freqReal MHz"; $fmax = [math]::Round((Num (CZ $ch 'Memory Max Frequency')) * 2); if ($fmax) { AddT $t 'Frequência máxima do controlador' "$fmax MHz" }; if ($xmp) { AddT $t 'Perfil XMP do pente' "$xmp MHz" }
    AddT $t 'Timings (CL-tRCD-tRP-tRAS)' ("{0}-{1}-{2}-{3}" -f (CZ $ch 'CAS# latency (CL)'), (CZ $ch 'RAS# to CAS# delay (tRCD)'), (CZ $ch 'RAS# Precharge (tRP)'), (CZ $ch 'Cycle Time (tRAS)')).Trim('-')
    AddT $t 'Command rate' (CZ $ch 'Command Rate (CR)'); AddT $t 'Pente(s)' $marca; AddT $t 'Capacidade máxima da placa' $(if ($d.RamMax) { Fmt $d.RamMax })
    [void]$pecas.Add((Peca 'ram' "$ramGB GB $tipoRam · $marca" 'É a mesa de trabalho do computador: tudo o que está aberto agora fica em cima dela. Mesa pequena = vive guardando e tirando coisas da gaveta (o disco), e tudo fica lento.' `
        "Cada aba do navegador, cada janela de IA, cada plugin e sample do Ableton ocupa um pedaço da mesa. Como o vídeo é integrado, ele também pega $(Fmt ($d.RamInstalada - $d.RamTotal)) dela." `
        $av 'Quantidade e configuração boas para o seu uso.' $cuid $t))

    # --- Placa-mãe
    $pl = $x.Placa; $bios = $x.Bios
    $sb = CZ $ch 'Southbridge'; $chipset = ($sb -replace '\s*rev\..*$', '')
    $biosData = $bios.ReleaseDate
    $biosVer = (CZ $dmi 'version'); if (-not $biosVer) { $biosVer = $bios.SMBIOSBIOSVersion }
    $whea = [int](Num (CZ $sw 'WHEA errors')); if (-not $whea) { $whea = $d.WHEA.Count }
    $av = Nova-Aval
    if ($biosData -and $biosData -lt (Get-Date).AddYears(-3)) { Sobe $av 'atencao' "A BIOS (versão $biosVer) é de $($biosData.ToString('MM/yyyy')); versões novas corrigem estabilidade, compatibilidade de memória e liberam processadores mais novos." }
    if ($whea) { Sobe $av 'atencao' "O Windows guardou $whea erro(s) graves de hardware (WHEA). Costuma ser memória instável, fonte ou BIOS antiga." }
    $t = [ordered]@{}
    AddT $t 'Fabricante' $pl.Manufacturer; AddT $t 'Modelo' $pl.Product; AddT $t 'Modelo (CPU-Z)' (CZ @(Pares-CpuZ $sec['Monitoring']) 'Mainboard Model'); AddT $t 'Chipset' $chipset
    AddT $t 'Ponte norte' (CZ $ch 'Northbridge'); AddT $t 'Barramento' (CZ $ch 'Bus Specification'); AddT $t 'Slot de vídeo' ("{0} {1}" -f (CZ $ch 'Graphic Interface'), (CZ $ch 'PCI-E Link Width')).Trim()
    AddT $t 'BIOS' "$($bios.Manufacturer) $biosVer"; if ($biosData) { AddT $t 'Data da BIOS' $biosData.ToString('dd/MM/yyyy') }; AddT $t 'UEFI' (CZ @(Pares-CpuZ $sec['BIOS']) 'UEFI')
    AddT $t 'Chip de sensores' ("{0} {1}" -f (CZ @(Pares-CpuZ $sec['LPCIO']) 'LPCIO Vendor'), (CZ @(Pares-CpuZ $sec['LPCIO']) 'LPCIO Model')).Trim(); AddT $t 'Slots de RAM' $d.Slots; AddT $t 'Erros WHEA' $whea
    $marcaPl = "$($pl.Manufacturer)"
    [void]$pecas.Add((Peca 'placa' "$marcaPl $($pl.Product)$(if($chipset){" (chipset $chipset)"})" 'É o esqueleto e as ruas do computador: liga todas as peças entre si e decide quais peças novas cabem.' `
        "Define os upgrades possíveis: $(if($soquete){"processadores $soquete, "})até $($d.Slots) pentes de RAM$(if($d.RamMax){" (máx. $(Fmt $d.RamMax))"}) e o slot para placa de vídeo." `
        $av 'BIOS recente e nenhum erro de hardware registrado.' @("Atualize a BIOS pelo site da $marcaPl (página do modelo $($pl.Product)) só com energia garantida: queda de luz no meio estraga a placa.", 'Instale o driver de chipset da AMD/Intel mais recente.', 'Mantenha o gabinete limpo e com o ar circulando.') $t))

    # --- Vídeo
    $da = @(if ($sec) { @(Blocos-CpuZ $sec['Display Adapters'] '^Display adapter') } else { @() })
    foreach ($g in @($d.GPU | Where-Object { $_.Name -notmatch 'Remote|Virtual|Parsec|Meta|Basic Display' })) {
        $bl = $da | Where-Object { ($_.L -join "`n") -match [regex]::Escape("$($g.Name)") } | Select-Object -First 1
        $pg = if ($bl) { @(Pares-CpuZ $bl.L) } else { @() }
        $integ = "$($g.Name)" -match 'Vega|Radeon\(TM\) Graphics|UHD|Iris|HD Graphics|Intel\(R\) Graphics' -or ($nome -match 'Graphics' -and "$($g.Name)" -match 'Radeon')
        $av = Nova-Aval
        if ($g.DriverDate -and $g.DriverDate -lt (Get-Date).AddMonths(-12)) { Sobe $av 'atencao' "O driver é de $($g.DriverDate.ToString('MM/yyyy')): drivers novos trazem correções, desempenho e menos travamentos." }
        if ($integ -and ($nP -eq 1 -or $canais -match '^1 x')) { Sobe $av 'atencao' 'Por ser integrado, depende da RAM; com 1 pente só ele perde bastante desempenho.' }
        $t = [ordered]@{}
        AddT $t 'Nome' $g.Name; AddT $t 'Fabricante' (CZ $pg 'Board Manufacturer'); AddT $t 'Núcleos de sombreamento' (CZ $pg 'Cores'); AddT $t 'ROPs' (CZ $pg 'ROP Units')
        AddT $t 'Memória de vídeo' (CZ $pg 'Memory size'); AddT $t 'Tipo' $(if ($integ) { 'integrado ao processador (usa a RAM)' } else { 'placa dedicada' })
        AddT $t 'Driver' $g.DriverVersion; if ($g.DriverDate) { AddT $t 'Data do driver' $g.DriverDate.ToString('dd/MM/yyyy') }; AddT $t 'WDDM' (CZ $pg 'WDDM Model'); AddT $t 'Link PCIe' (CZ $pg 'Current Link Speed')
        if ($x.Tela) { AddT $t 'Resolução atual' "$($x.Tela.CurrentHorizontalResolution) x $($x.Tela.CurrentVerticalResolution) @ $($x.Tela.CurrentRefreshRate) Hz" }
        $fab = if ("$($g.Name)" -match 'AMD|Radeon') { 'AMD Software (amd.com/support)' } elseif ("$($g.Name)" -match 'NVIDIA|GeForce') { 'NVIDIA App (nvidia.com)' } else { 'Intel Driver & Support Assistant' }
        [void]$pecas.Add((Peca 'gpu' $g.Name "É o pintor da tela: desenha tudo o que você vê, das janelas aos jogos.$(if($integ){' Este é integrado: mora dentro do processador e pega um pedaço da RAM emprestado.'})" `
            $(if ($integ) { 'Para navegar, ver vídeos e usar o Ableton é suficiente; jogos pesados, edição de vídeo e IA local pedem uma placa dedicada.' } else { 'Roda jogos, vídeo e IA local; também alivia o processador na hora de desenhar a tela.' }) `
            $av 'Driver em dia e funcionando bem.' @("Atualize o driver pelo $fab.", $(if ($integ) { 'Dois pentes de RAM (dual channel) deixam o vídeo integrado bem mais rápido.' } else { 'Limpe a poeira das ventoinhas da placa a cada 6 meses.' }), 'Se a imagem travar ou piscar, reinstale o driver antes de culpar a peça.') $t))
    }

    # --- Armazenamento (um cartão por disco)
    foreach ($k in $discosInfo) {
        $av = Nova-Aval
        if ($k.Saude -and $k.Saude -ne 'Healthy') { Sobe $av 'trocar' "O Windows marcou a saúde deste disco como '$($k.Saude)'." }
        if ($k.Realocados -gt 50 -or $k.Pendentes -gt 10 -or $k.Incorrigiveis -gt 10) { Sobe $av 'trocar' "Tem setores defeituosos ($($k.Realocados) realocados, $($k.Pendentes) pendentes, $($k.Incorrigiveis) incorrigíveis): está morrendo." }
        elseif ($k.Realocados -gt 0 -or $k.Pendentes -gt 0 -or $k.Incorrigiveis -gt 0) { Sobe $av 'atencao' "Já apareceram setores defeituosos ($($k.Realocados) realocados, $($k.Pendentes) pendentes, $($k.Incorrigiveis) incorrigíveis)." }
        if ($k.ErrosWin -gt 0) { Sobe $av 'atencao' "O Windows teve problema para ler/gravar neste disco $($k.ErrosWin) vez(es) nos últimos 14 dias (erro de disco)." }
        if ($k.Crc -ge 50) { Sobe $av 'atencao' ("Há {0:N0} erros de comunicação entre o disco e a placa: troque o cabo SATA (e a porta, se continuar)." -f $k.Crc) }
        if ($k.Horas -ge 35000) { Sobe $av 'atencao' ("Já ficou ligado {0:N0} horas (≈ {1:N1} anos sem parar); HDs costumam durar 3-6 anos de uso." -f $k.Horas, ($k.Horas / 8766)) }
        if ($k.Ciclos -ge 600000) { Sobe $av 'atencao' ("O braço de leitura já estacionou {0:N0} vezes (o projeto prevê ~600 mil)." -f $k.Ciclos) }
        if ($k.Desgaste -ge 70) { Sobe $av 'atencao' "Já gastou $($k.Desgaste)% da vida útil." }
        if ($k.Temp -ge 55) { Sobe $av 'atencao' "Está quente: $($k.Temp) °C." }
        foreach ($v in $k.Volumes) { if ($v.Pct -lt 15) { Sobe $av 'atencao' "A unidade $($v.Letra) está com só $($v.Pct)% livre ($(Fmt $v.Livre)); abaixo de ~10% o Windows fica lento." } }
        $letras = ($k.Volumes | ForEach-Object { $_.Letra }) -join ', '
        $sistema = $k.Volumes | Where-Object { $_.Letra -eq $env:SystemDrive }
        $oque = if ($k.Ssd) { 'É um armário rápido: guarda tudo (Windows, programas, arquivos) mesmo com o PC desligado. SSD não tem peças que se mexem e abre as coisas em segundos.' } else { 'É um armário antigo de gavetas giratórias: um disco que gira e um braço que lê. Guarda bastante, mas é lento e se desgasta com o tempo e com pancadas.' }
        $uso = if ($sistema) { "Aqui está o Windows e os programas ($letras): a velocidade dele define quanto o PC demora para ligar e abrir as coisas." } else { "Guarda arquivos, projetos e samples (unidade $letras). Ler sample de HD é mais lento que de SSD." }
        $cuid = if ($k.Ssd) { @('Mantenha pelo menos 15-20% livre (use a Limpeza e o WizTree).', 'Não precisa desfragmentar: o Windows faz o TRIM sozinho.', 'Guarde cópia do que importa em outro disco ou na nuvem.') } else { @('Faça backup do que importa: HD antigo avisa pouco antes de parar.', 'Não mexa nem bata no gabinete com o PC ligado.', 'Acompanhe no CrystalDiskInfo; se os setores realocados/pendentes subirem, troque por um SSD.') }
        $t = [ordered]@{}
        AddT $t 'Modelo' $k.Nome; AddT $t 'Tipo' $(if ($k.Ssd) { 'SSD' } else { 'HD (disco rígido)' }); AddT $t 'Conexão' $k.Bus; AddT $t 'Capacidade' (Fmt $k.Tamanho); AddT $t 'Unidades' $letras
        AddT $t 'Saúde (Windows)' $k.Saude; AddT $t 'Firmware' $k.Firmware; AddT $t 'Rotação' $k.Rotacao; AddT $t 'Recursos' $k.Recursos
        if ($k.Temp) { AddT $t 'Temperatura' "$($k.Temp) °C" }; if ($k.Horas) { AddT $t 'Horas ligado' ('{0:N0}' -f $k.Horas) }; if ($null -ne $k.Desgaste) { AddT $t 'Desgaste' "$($k.Desgaste)%" }
        AddT $t 'Setores realocados' $k.Realocados; AddT $t 'Setores pendentes' $k.Pendentes; AddT $t 'Setores incorrigíveis' $k.Incorrigiveis; AddT $t 'Erros de cabo (CRC)' $k.Crc
        if ($k.Ciclos) { AddT $t 'Ciclos do braço' ('{0:N0}' -f $k.Ciclos) }; AddT $t 'Erros do Windows (14 dias)' $k.ErrosWin
        [void]$pecas.Add((Peca 'disco' "$($k.Nome) · $(if($k.Ssd){'SSD'}else{'HD'}) $(Fmt $k.Tamanho)$(if($letras){" ($letras)"})" $oque $uso $av 'Sem setores ruins, sem erros e com espaço sobrando.' $cuid $t))
    }

    # --- Áudio
    $aud = @($x.AudioPnp | Where-Object { $_.Name })
    $interf = @($aud | Where-Object { $_.Name -match 'Focusrite|Scarlett|Behringer|UMC|Steinberg|UR\d|Audient|MOTU|PreSonus|Universal Audio|Volt|Arturia|Komplete Audio|RME|SSL|M-Audio|Roland|Yamaha|Tascam' })
    $av = Nova-Aval
    if (-not $interf.Count) { Sobe $av 'atencao' "Só o som da placa-mãe ($((($aud | ForEach-Object { $_.Name }) -join ', '))): funciona, mas no Ableton dá mais atraso e estalos que uma interface de áudio com ASIO próprio." }
    foreach ($a in $aud) { if ($a.Status -and $a.Status -ne 'OK') { Sobe $av 'atencao' "O dispositivo $($a.Name) está com status '$($a.Status)'." } }
    $t = [ordered]@{}; $i = 1; foreach ($a in $aud) { AddT $t "Dispositivo $i" "$($a.Name) · $($a.Manufacturer) · $($a.Status)"; $i++ }
    AddT $t 'Plano de energia' (($d.Plano -split '\(')[-1].Trim(' )'))
    [void]$pecas.Add((Peca 'audio' $(if ($interf.Count) { $interf[0].Name } else { ($aud | Select-Object -First 1).Name }) 'É a boca e o ouvido do computador: transforma o som digital em sinal para o fone/caixa e a voz do microfone em dados.' `
        'No Ableton é ele que define o atraso entre tocar e ouvir (latência) e se aparecem estalos.' $av 'Interface de áudio dedicada encontrada.' `
        @('No Ableton use driver ASIO (da interface, ou ASIO4ALL/FlexASIO no som on-board) com buffer 256-512 para mixar.', 'Se ouvir estalos, rode o LatencyMon 5 minutos para achar o driver culpado.', 'Upgrade recomendado: interface USB (Behringer UMC22/UMC202HD, Focusrite Scarlett Solo, Audient EVO 4).') $t))

    # --- Rede
    foreach ($n in @($x.Rede)) {
        $av = Nova-Aval
        $cabo = "$($n.MediaType)" -match '802\.3' -or "$($n.InterfaceDescription)" -match 'GBE|Ethernet|Gigabit|PCIe FE'
        if ("$($n.Status)" -ne 'Up') { Sobe $av 'atencao' "Desconectada agora (status $($n.Status))." }
        elseif ($cabo -and "$($n.LinkSpeed)" -match '^(10|100) Mbps') { Sobe $av 'atencao' "O cabo está ligado a só $($n.LinkSpeed): costuma ser cabo velho/ruim ou porta do roteador limitada." }
        $t = [ordered]@{}
        AddT $t 'Nome no Windows' $n.Name; AddT $t 'Placa' $n.InterfaceDescription; AddT $t 'Status' $n.Status; AddT $t 'Velocidade do link' $n.LinkSpeed; AddT $t 'Tipo' $(if ($cabo) { 'cabo (Ethernet)' } else { 'sem fio (Wi-Fi)' })
        AddT $t 'Driver' "$($n.DriverProvider) $($n.DriverVersionString)"; AddT $t 'Data do driver' $n.DriverDate
        [void]$pecas.Add((Peca 'rede' "$($n.InterfaceDescription) · $(if($cabo){'cabo'}else{'Wi-Fi'}) $($n.LinkSpeed)" 'É a porta de entrada da internet: liga o PC ao roteador, por cabo ou Wi-Fi.' `
            'Downloads, IA na nuvem, streaming, chamadas e jogos online dependem dela (e da velocidade do seu plano de internet).' $av "Conectada a $($n.LinkSpeed), sem problema." `
            @('Prefira cabo ao Wi-Fi para jogos, chamadas e downloads grandes.', 'Se a velocidade cair para 100 Mbps, troque o cabo (Cat5e ou Cat6).', 'Atualize o driver da placa de rede se a conexão cair sozinha.') $t))
    }

    # --- Monitor
    $mons = @(if ($sec) { @(Blocos-CpuZ $sec['Display Monitors'] '^Monitor \d') } else { @() })
    $i = 0
    foreach ($m in @($x.Monitores)) {
        $pm = if ($mons.Count -gt $i) { @(Pares-CpuZ $mons[$i].L) } else { @() }; $i++
        $res = CZ $pm 'Max Resolution'; $pol = CZ $pm 'Size'
        $av = Nova-Aval
        $baixa = $res -match '^(\d+) x (\d+)' -and [int]$Matches[1] -lt 1600
        $t = [ordered]@{}
        AddT $t 'Modelo' $(if (CZ $pm 'Model') { CZ $pm 'Model' } else { $m.Nome }); AddT $t 'Fabricante (código)' $m.Fabricante; AddT $t 'Código do produto' $m.Codigo; AddT $t 'Fabricado em' $(if ($m.Ano) { "$($m.Ano)" })
        AddT $t 'Tamanho' $pol; AddT $t 'Resolução máxima' $res; AddT $t 'Frequência vertical' (CZ $pm 'Vertical Freq. Range'); AddT $t 'Conectado em' (CZ $pm 'Adapter')
        $modelo = "$($m.Nome)$(if($pol){" $pol"})$(if($res){" · $res"})"
        [void]$pecas.Add((Peca 'monitor' $modelo 'É a janela por onde você vê tudo o que o computador faz.' `
            'Quanto maior a resolução, mais trilhas e plugins do Ableton cabem na tela ao mesmo tempo.' $av $(if ($baixa) { "Funciona bem; só a resolução ($res) é baixa e mostra pouca coisa de uma vez." } else { 'Funcionando, com boa resolução.' }) `
            @('Limpe só com pano de microfibra seco.', "Use a resolução nativa$(if($res){" ($res)"}) em Configurações > Sistema > Tela.", $(if ($baixa) { 'Se for trocar, um monitor Full HD (1920x1080) de 22-24" já mostra bem mais trilhas.' } else { 'Diminua o brilho à noite para cansar menos a vista.' })) $t))
    }

    # --- Fonte
    $av = Nova-Aval
    if ($d.Desligamentos.Count) { Sobe $av 'atencao' "O PC desligou sozinho $($d.Desligamentos.Count) vez(es) em 14 dias (Kernel-Power 41). Se não foi queda de luz, a fonte é a primeira suspeita, junto com superaquecimento." }
    if ($whea) { Sobe $av 'atencao' "Os $whea erro(s) graves de hardware também podem vir de energia instável." }
    $t = [ordered]@{ 'Detecção' = 'O Windows não consegue ler o modelo nem a potência da fonte: ela não tem chip de identificação.' }
    foreach ($r in $hw) { if ($r.Chave -match '^Voltage' -and $r.Valor -match '\((3VCC|AVCC|\+?12V|\+?5V|VIN1|VCC|3VSB|VBAT)\)') { AddT $t "Tensão $($Matches[1])" ($r.Valor -replace '\s*\[0x[0-9A-F]+\]', '') } }
    [void]$pecas.Add((Peca 'fonte' 'Não detectável pelo Windows (confira a etiqueta)' 'É o coração que bombeia energia: transforma a energia da tomada nas tensões que cada peça usa. Fonte fraca, velha ou genérica faz o PC desligar sozinho.' `
        'Se ela falhar, nada liga; se oscilar, o PC reinicia do nada, perde trabalho do Ableton e pode danificar discos.' $av 'Nenhum desligamento inesperado registrado.' `
        @('Abra a tampa lateral (PC desligado da tomada) e anote a etiqueta: marca, modelo, potência (W) e selo 80 Plus.', 'Para este PC uma fonte de marca boa de 400-500 W 80 Plus é suficiente; fuja das genéricas sem selo.', 'Use filtro de linha ou nobreak: queda e pico de luz também desligam o PC.') $t))

    , $pecas
}

# monta os dados de cada disco físico (Windows + S.M.A.R.T. do CPU-Z + erros do Windows)
function Montar-Discos($d, $sec) {
    $blocos = @(if ($sec -and $sec.Contains('Storage')) { @(Blocos-CpuZ $sec['Storage'] '^Drive\t') } else { @() })
    $err = @{}
    foreach ($e in $d.ErrosDisco) { if ("$($e.Message)" -match '(?:Disco|Disk|Harddisk)\s?(\d+)') { $err[[int]$Matches[1]] = 1 + [int]$err[[int]$Matches[1]] } }
    foreach ($k in ($d.Discos | Sort-Object Num)) {
        $bl = $blocos | Where-Object { (CZ @(Pares-CpuZ $_.L) 'Name') -eq "$($k.Nome)".Trim() } | Select-Object -First 1
        $pb = if ($bl) { @(Pares-CpuZ $bl.L) } else { @() }
        $sm = if ($bl) { @(Ler-Smart $bl.L) } else { @() }
        $tmp = $k.Temp; if (-not $tmp) { $a = Smart $sm 194; if (-not $a) { $a = Smart $sm 190 }; if ($a -and $a.Byte0 -gt 0 -and $a.Byte0 -lt 100) { $tmp = $a.Byte0 } }
        $hrs = $k.Horas; if (-not $hrs) { $a = Smart $sm 9; if ($a) { $hrs = $a.Bruto } }
        $des = $k.Desgaste; if ($null -eq $des) { foreach ($idv in 231, 169, 177) { $a = Smart $sm $idv; if ($a -and $a.Atual -le 100 -and $a.Atual -gt 0) { $des = 100 - $a.Atual; break } } }
        $val = { param($id) $a = Smart $sm $id; if ($a) { [double]$a.Bruto } else { 0 } }
        $ssd = "$($k.Tipo)" -eq 'SSD' -or (CZ $pb 'Type') -match 'SSD'
        [pscustomobject]@{ Num = $k.Num; Nome = "$($k.Nome)".Trim(); Ssd = $ssd; Bus = $k.Bus; Tamanho = $k.Tamanho; Saude = $k.Saude; Temp = $tmp; Horas = $hrs; Desgaste = $des
            Realocados = (& $val 5); Pendentes = (& $val 197); Incorrigiveis = [math]::Max((& $val 198), $($a = Smart $sm 187; if ($a -and $a.Atual -lt 100) { [double]$a.Bruto } else { 0 })); Crc = (& $val 199); Ciclos = (& $val 193)
            ErrosWin = [int]$err[[int]$k.Num]; Firmware = (CZ $pb 'Revision'); Rotacao = (CZ $pb 'Rotation speed'); Recursos = (CZ $pb 'Features'); Smart = $sm
            Volumes = @($d.Volumes | Where-Object { $_.Disco -eq $k.Nome }) }
    }
}

$script:CssBase = @'
body{font-family:Segoe UI,Arial,sans-serif;background:#0f1218;color:#e6e9ef;padding:28px;max-width:1150px;margin:auto}h1{margin:0 0 4px}h2{margin-top:30px;border-bottom:1px solid #2a3040;padding-bottom:6px}.sub{color:#8a93a6}
.nota{display:inline-flex;align-items:center;justify-content:center;width:100px;height:100px;border-radius:50%;font-size:34px;font-weight:700;border:6px solid;float:right}
.abas{margin:22px 0 6px;clear:both}.abas button{background:#232b3a;color:#fff;border:0;border-radius:8px;padding:10px 18px;font-size:15px;margin-right:6px;cursor:pointer}.abas button.on{background:#24528f}
.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px;margin-top:14px}
.peca{background:#171c26;border-radius:10px;padding:14px 16px;border-top:5px solid;line-height:1.45}.peca .topo{display:flex;gap:10px;align-items:flex-start}.peca .ico{font-size:28px}
.peca small{color:#8a93a6;text-transform:uppercase;font-size:11px;letter-spacing:.5px}.peca h3{margin:2px 0 0;font-size:16px}.peca p{margin:8px 0;font-size:14px}.peca ul{margin:4px 0 0 18px;padding:0;font-size:13.5px;color:#c9d0dd}
.selo{margin-left:auto;border-radius:20px;padding:3px 12px;font-weight:700;font-size:13px;white-space:nowrap;color:#10141c}.motivo{background:#1e2533;border-radius:6px;padding:8px 10px}
.rec{background:#171c26;border-left:6px solid;border-radius:6px;padding:9px 14px;margin:7px 0;line-height:1.45}.rec b{display:inline-block;min-width:160px}
table{border-collapse:collapse;width:100%;margin:8px 0}td,th{padding:5px 10px;border-bottom:1px solid #222838;text-align:left;font-size:13.5px;vertical-align:top}th{color:#8a93a6;font-weight:600}td:first-child{color:#a9b3c6;width:32%}
h3.t{margin:22px 0 4px;color:#9cc3ff}details{background:#171c26;border-radius:8px;padding:10px 14px;margin-top:18px}summary{cursor:pointer;font-weight:600}pre{white-space:pre;overflow:auto;font-size:12px;color:#c9d0dd;max-height:600px}
'@
$IconePeca = @{ cpu = '🧠'; ram = '🗂️'; placa = '🧩'; gpu = '🎨'; disco = '💾'; audio = '🔊'; rede = '🌐'; monitor = '🖥️'; fonte = '🔌'; bateria = '🔋'; porta_carga = '🔌'; soc = '🧠'; camera = '📷'; sensores = '📡'; tela = '📱'; armazenamento = '💾' }
$NomePeca = @{ cpu = 'Processador'; ram = 'Memória RAM'; placa = 'Placa-mãe'; gpu = 'Vídeo'; disco = 'Armazenamento'; audio = 'Áudio'; rede = 'Rede'; monitor = 'Monitor'; fonte = 'Fonte de energia'
    bateria = 'Bateria'; porta_carga = 'Entrada do carregador'; soc = 'Processador (SoC)'; camera = 'Câmera'; sensores = 'Sensores'; tela = 'Tela'; armazenamento = 'Armazenamento' }
$SeloEstado = @{ bom = @('Bom', '#3ddc84'); atencao = @('Atenção', '#f5d547'); trocar = @('Trocar', '#ff5c5c') }

# pares chave/valor de hashtable ordenada (PC) ou de objeto vindo de JSON (celular)
function Pares-Obj($o) {
    if ($null -eq $o) { return }
    if ($o -is [System.Collections.IDictionary]) { foreach ($k in $o.Keys) { [pscustomobject]@{ Chave = "$k"; Valor = "$($o[$k])" } } }
    else { foreach ($pr in $o.psobject.Properties) { [pscustomobject]@{ Chave = $pr.Name; Valor = "$($pr.Value)" } } }
}
function Html-Cartoes($pecas) {
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine("<div class='grade'>")
    foreach ($p in $pecas) {
        $tipo = "$($p.tipo)"; $est = "$($p.estado)"; if (-not $SeloEstado.ContainsKey($est)) { $est = 'atencao' }
        $selo = $SeloEstado[$est]; $ico = if ($IconePeca.ContainsKey($tipo)) { $IconePeca[$tipo] } else { '🔧' }
        $rot = if ($NomePeca.ContainsKey($tipo)) { $NomePeca[$tipo] } else { ($tipo -replace '_', ' ') }
        [void]$sb.AppendLine("<div class='peca' style='border-color:$($selo[1])'><div class='topo'><span class='ico'>$ico</span><div><small>$(Html $rot)</small><h3>$(Html $p.modelo)</h3></div><span class='selo' style='background:$($selo[1])'>$($selo[0])</span></div>")
        if ($p.oQueE) { [void]$sb.AppendLine("<p><b>O que é:</b> $(Html $p.oQueE)</p>") }
        if ($p.funcaoNoUso) { [void]$sb.AppendLine("<p><b>No seu uso:</b> $(Html $p.funcaoNoUso)</p>") }
        if ($p.motivo) { [void]$sb.AppendLine("<p class='motivo'><b>Estado — $($selo[0]):</b> $(Html $p.motivo)</p>") }
        $cc = @($p.comoCuidar | Where-Object { $_ })
        if ($cc.Count) { [void]$sb.AppendLine('<b>Como cuidar</b><ul>'); foreach ($c in $cc) { [void]$sb.AppendLine("<li>$(Html $c)</li>") }; [void]$sb.AppendLine('</ul>') }
        [void]$sb.AppendLine('</div>')
    }
    [void]$sb.AppendLine('</div>')
    $sb.ToString()
}
function Html-Tabela([string]$titulo, $pares) {
    $l = @($pares | Where-Object { "$($_.Valor)".Trim() })
    if (-not $l.Count) { return '' }
    $s = "<h3 class='t'>$(Html $titulo)</h3><table>"
    foreach ($x in $l) { $s += "<tr><td>$(Html $x.Chave)</td><td>$(Html $x.Valor)</td></tr>" }
    $s + '</table>'
}
function Html-Grade([string]$titulo, [string[]]$cab, $linhas) {
    if (-not @($linhas).Count) { return '' }
    $s = "<h3 class='t'>$(Html $titulo)</h3><table><tr>" + (($cab | ForEach-Object { "<th>$(Html $_)</th>" }) -join '') + '</tr>'
    foreach ($r in $linhas) { $s += '<tr>' + (($r | ForEach-Object { "<td>$(Html $_)</td>" }) -join '') + '</tr>' }
    $s + '</table>'
}
function Calcular-Nota($rec) {
    $n = 100; foreach ($x in $rec) { $n -= switch ($x.Nivel) { 'crítico' { 15 } 'alto' { 8 } 'médio' { 3 } default { 0 } } }
    [math]::Max(5, $n)
}
function Ultima-Limpeza {
    $c = Ler-Config; $b = [double]$c.ultimoLiberadoBytes
    if (-not $b -and (Test-Path $LogFile)) {
        $l = Get-Content $LogFile -Encoding UTF8 | Where-Object { $_ -match 'Limpeza (rápida|profunda) - ([\d\.,]+) (KB|MB|GB|TB) liberados' } | Select-Object -Last 1
        if ($l -and $l -match '- ([\d\.,]+) (KB|MB|GB|TB) liberados') { $b = [double]::Parse(($Matches[1] -replace '\.', '' -replace ',', '.'), [Globalization.CultureInfo]::InvariantCulture) * @{ KB = 1KB; MB = 1MB; GB = 1GB; TB = 1TB }[$Matches[2]] }
    }
    [ordered]@{ ultima = "$($c.ultimaLimpeza)"; liberadoBytes = [int64]$b }
}

function Gerar-RelatorioTecnico {
    $cz = Rodar-CpuZ
    $sec = if ($cz -and $cz.Texto) { Ler-CpuZ $cz.Texto } else { $null }
    $d = Coletar
    $x = Coletar-Tecnico
    $rec = Recomendar $d
    $discos = @(Montar-Discos $d $sec)
    $pecas = Montar-Pecas $d $x $sec $discos
    $nota = Calcular-Nota $rec
    $agora = Get-Date

    # ---- JSON compartilhado com o app de celular (formato v1)
    $json = [ordered]@{ versao = 1; dispositivo = 'pc'; nome = $env:COMPUTERNAME; quando = $agora.ToString('yyyy-MM-ddTHH:mm:sszzz'); nota = $nota
        pecas = [object[]]$pecas
        recomendacoes = [object[]]@($rec | ForEach-Object { [ordered]@{ nivel = $_.Nivel; area = $_.Area; texto = $_.Texto } })
        limpeza = (Ultima-Limpeza) }
    [IO.File]::WriteAllText((Join-Path $Dados 'pc-saude.json'), (ConvertTo-Json -InputObject $json -Depth 6), (New-Object System.Text.UTF8Encoding($false)))

    # ---- HTML
    $corNota = if ($nota -ge 80) { '#3ddc84' } elseif ($nota -ge 55) { '#f5d547' } else { '#ff5c5c' }
    $sb = New-Object System.Text.StringBuilder
    function W($t) { [void]$sb.AppendLine($t) }
    W "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'><title>PC Saúde — Relatório técnico</title><style>$($script:CssBase)</style></head><body>"
    W "<div class='nota' style='border-color:$corNota;color:$corNota'>$nota</div>"
    W "<h1>Peças do PC — $(Html $env:COMPUTERNAME)</h1><div class='sub'>$($agora.ToString('dd/MM/yyyy HH:mm')) · $(Html $d.OS)$(if(-not $d.Admin){' · rodou sem administrador (temperatura e desgaste dos discos pelo Windows podem faltar)'})</div>"
    if (-not $cz) { W "<p class='rec' style='border-color:#f5d547'>O CPU-Z não está instalado, então este relatório usa só os dados do Windows (sem SPD da memória, timings, sensores e S.M.A.R.T. detalhado). Para instalar: botão Instalar ao lado de CPU-Z no painel, ou <code>winget install --id CPUID.CPU-Z -e</code>.</p>" }
    elseif ($cz.Erro) { W "<p class='rec' style='border-color:#f5d547'>CPU-Z: $(Html $cz.Erro) O relatório seguiu só com os dados do Windows.</p>" }
    W "<div class='abas'><button id='bS' class='on' onclick=`"aba('S')`">🙂 Simples</button><button id='bT' onclick=`"aba('T')`">🔬 Técnico</button></div>"

    # aba Simples
    W "<div id='S'><p class='sub'>Cada peça do computador explicada sem termos difíceis. O selo mostra o estado: <b style='color:#3ddc84'>Bom</b>, <b style='color:#f5d547'>Atenção</b> ou <b style='color:#ff5c5c'>Trocar</b>.</p>"
    W (Html-Cartoes $pecas)
    $top = @($rec | Where-Object { $_.Nivel -in 'crítico', 'alto' })
    if ($top.Count) {
        W '<h2>O mais importante a fazer</h2>'
        $cores = @{ 'crítico' = '#ff5c5c'; 'alto' = '#ff9f43' }
        foreach ($r in $top) { W "<div class='rec' style='border-color:$($cores[$r.Nivel])'><b style='color:$($cores[$r.Nivel])'>$(Html $r.Area)</b> $(Html $r.Texto)</div>" }
    }
    W '</div>'

    # aba Técnico
    W "<div id='T' style='display:none'>"
    foreach ($p in $pecas) { if ($p.tipo -ne 'disco') { W (Html-Tabela "$($NomePeca[$p.tipo]) — $($p.modelo)" (Pares-Obj $p.tecnico)) } }
    if ($x.Cache.Count) { W (Html-Grade 'Caches (Windows)' @('Nível', 'Tamanho', 'Associatividade') @($x.Cache | ForEach-Object { , @("L$($_.Level - 2)", "$($_.InstalledSize) KB", "$($_.Associativity)") })) }
    W (Html-Grade 'Pentes de memória (Windows)' @('Slot', 'Capacidade', 'Velocidade', 'Fabricante', 'Part number') @($d.Pentes | ForEach-Object { , @("$($_.DeviceLocator) $($_.BankLabel)", (Fmt $_.Capacity), "$($_.ConfiguredClockSpeed) / $($_.Speed) MHz", "$($_.Manufacturer)", "$($_.PartNumber)".Trim()) }))
    if ($sec) {
        $n = 1
        foreach ($b in @(Blocos-CpuZ $sec['Memory SPD'] '^DIMM #' | Where-Object { -not ($_.L -match 'SPD registers') })) {
            W (Html-Tabela "SPD do pente $n (CPU-Z): fabricante, part number, tensões, perfis JEDEC/XMP" @(Pares-CpuZ $b.L | Where-Object { $_.Chave -notmatch '^DIMM #|SMBus' })); $n++
        }
    }
    foreach ($k in $discos) {
        $pk = $pecas | Where-Object { $_.tipo -eq 'disco' -and $_.modelo -like "$($k.Nome)*" } | Select-Object -First 1
        if ($pk) { W (Html-Tabela "Disco $($k.Num) — $($k.Nome)" (Pares-Obj $pk.tecnico)) }
        if ($k.Smart.Count) { W (Html-Grade "S.M.A.R.T. — $($k.Nome)" @('ID', 'Atributo', 'Atual', 'Pior', 'Valor bruto') @($k.Smart | ForEach-Object { , @($_.Hex, $_.Nome, "$($_.Atual)", "$($_.Pior)", ('{0:N0}' -f $_.Bruto)) })) }
    }
    W (Html-Grade 'Volumes' @('Unidade', 'Rótulo', 'Disco', 'Livre', 'Total') @($d.Volumes | ForEach-Object { , @($_.Letra, "$($_.Rotulo)", "$($_.Disco)", "$(Fmt $_.Livre) ($($_.Pct)%)", (Fmt $_.Tamanho)) }))
    W (Html-Grade 'Controladoras USB' @('Nome', 'Fabricante', 'Status') @($x.Usb | ForEach-Object { , @("$($_.Name)", "$($_.Manufacturer)", "$($_.Status)") }))
    if ($sec -and $sec.Contains('USB Devices')) { W (Html-Grade 'Dispositivos USB (CPU-Z)' @('Dispositivo') @(Pares-CpuZ $sec['USB Devices'] | ForEach-Object { , @($_.Valor) })) }
    if ($x.Bateria.Count) { W (Html-Grade 'Bateria' @('Nome', 'Carga', 'Status') @($x.Bateria | ForEach-Object { , @("$($_.Name)", "$($_.EstimatedChargeRemaining)%", "$($_.Status)") })) } else { W "<h3 class='t'>Bateria</h3><p class='sub'>Nenhuma bateria (PC de mesa).</p>" }
    if ($sec) {
        $hw = @(Pares-CpuZ $sec['Hardware Monitors']); $mon = ''; $lin = @()
        foreach ($r in $hw) { if ($r.Chave -eq 'Hardware monitor') { $mon = $r.Valor; continue }; if ($r.Chave -match '^(Voltage|Temperature|Fan|Power|Clock Speed|Utilization)' -and $r.Chave -notmatch '\(\*\)') { $lin += , @($mon, $r.Chave, ($r.Valor -replace '\s*\[0x[0-9A-F]+\]', '')) } }
        foreach ($r in @(Pares-CpuZ $sec['Processors Information'] | Where-Object { $_.Chave -match '^(Temperature|Voltage|Power) \d' })) { $lin += , @('Processador', $r.Chave, $r.Valor) }
        W (Html-Grade 'Sensores (CPU-Z): temperaturas, tensões e ventoinhas' @('Chip', 'Sensor', 'Leitura') $lin)
    }
    if ($x.Termica.Count) { W (Html-Grade 'Zonas térmicas (ACPI)' @('Zona', 'Temperatura') @($x.Termica | ForEach-Object { , @($_.Zona, "$($_.C) °C") })) }
    else { W "<p class='sub'>Zona térmica ACPI: esta placa não informa temperatura ao Windows (as leituras acima vêm do chip de sensores, pelo CPU-Z).</p>" }
    W "<h3 class='t'>Fonte de alimentação</h3><p>O Windows não detecta a fonte: ela não tem chip que diga marca, modelo ou potência. Como o PC registrou $($d.Desligamentos.Count) desligamento(s) inesperado(s) em 14 dias, vale abrir a tampa lateral (com o PC fora da tomada) e conferir a etiqueta: marca, modelo, potência em watts e selo 80 Plus. As tensões que a placa consegue medir estão na tabela de sensores.</p>"
    if ($sec) { $swp = @(Pares-CpuZ $sec['Software'] | Where-Object { $_.Chave -match 'Windows|DirectX|WHEA errors' }); W (Html-Tabela 'Software (CPU-Z)' $swp) }
    if ($cz -and $cz.Texto) { W "<details><summary>Relatório bruto do CPU-Z ($(Html $cz.Arquivo))</summary><pre>$(Html $cz.Texto)</pre></details>" }
    W '</div>'
    W "<script>function aba(a){document.getElementById('S').style.display=a=='S'?'':'none';document.getElementById('T').style.display=a=='T'?'':'none';document.getElementById('bS').className=a=='S'?'on':'';document.getElementById('bT').className=a=='T'?'on':''}</script>"
    W "<p class='sub' style='margin-top:30px'>Gerado pelo PC Saúde$(if($cz -and $cz.Exe){" com o CPU-Z ($(Html $cz.Exe))"}). Os mesmos dados ficam em $(Html (Join-Path $Dados 'pc-saude.json')) para o app de celular.</p></body></html>"
    $arq = Join-Path $Dados ("relatorio-tecnico-{0}.html" -f $agora.ToString('yyyy-MM-dd_HHmm'))
    [IO.File]::WriteAllText($arq, $sb.ToString(), (New-Object System.Text.UTF8Encoding($true)))
    Log "Relatório técnico gerado - nota $nota$(if(-not $cz){' (sem CPU-Z)'})"
    $arq
}

# ---- saúde do celular: lê o celular-saude.json (formato v1) exportado pelo app Android
function Gerar-HtmlCelular([string]$origem) {
    $txt = [IO.File]::ReadAllText($origem, [Text.Encoding]::UTF8)
    $j = $txt | ConvertFrom-Json
    if (-not $j.pecas) { throw 'O arquivo não tem a lista "pecas" do formato v1 do PC Saúde.' }
    $copia = Join-Path $Dados 'celular-saude.json'
    if ((Resolve-Path $origem).Path -ne $copia) { [IO.File]::WriteAllText($copia, $txt, (New-Object System.Text.UTF8Encoding($false))) }
    $nota = [int]$j.nota; $corNota = if ($nota -ge 80) { '#3ddc84' } elseif ($nota -ge 55) { '#f5d547' } else { '#ff5c5c' }
    $quando = "$($j.quando)"; try { $quando = ([datetime]::Parse($quando)).ToString('dd/MM/yyyy HH:mm') } catch {}
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine("<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'><title>PC Saúde — Celular</title><style>$($script:CssBase)</style></head><body>")
    if ($null -ne $j.nota) { [void]$sb.AppendLine("<div class='nota' style='border-color:$corNota;color:$corNota'>$nota</div>") }
    [void]$sb.AppendLine("<h1>📱 Saúde do celular — $(Html $j.nome)</h1><div class='sub'>Dados de $(Html $quando) · arquivo $(Html $origem)</div>")
    [void]$sb.AppendLine((Html-Cartoes @($j.pecas)))
    $recs = @($j.recomendacoes | Where-Object { $_ })
    if ($recs.Count) {
        $cores = @{ 'crítico' = '#ff5c5c'; 'alto' = '#ff9f43'; 'médio' = '#f5d547'; 'info' = '#5ab0ff'; 'ok' = '#3ddc84' }
        [void]$sb.AppendLine('<h2>Recomendações</h2>')
        foreach ($r in $recs) { $c = if ($cores.ContainsKey("$($r.nivel)")) { $cores["$($r.nivel)"] } else { '#5ab0ff' }; [void]$sb.AppendLine("<div class='rec' style='border-color:$c'><b style='color:$c'>$(Html $r.area)</b> $(Html $r.texto)</div>") }
    }
    [void]$sb.AppendLine('<h2>Dados técnicos</h2>')
    foreach ($p in @($j.pecas)) { $nm = if ($NomePeca.ContainsKey("$($p.tipo)")) { $NomePeca["$($p.tipo)"] } else { "$($p.tipo)" -replace '_', ' ' }; [void]$sb.AppendLine((Html-Tabela "$nm — $($p.modelo)" (Pares-Obj $p.tecnico))) }
    if ($j.limpeza) { [void]$sb.AppendLine("<p class='sub'>Última limpeza no celular: $(Html $j.limpeza.ultima) · $(Fmt ([double]$j.limpeza.liberadoBytes)) liberados</p>") }
    [void]$sb.AppendLine("<p class='sub'>Cópia salva em $(Html $copia).</p></body></html>")
    $arq = Join-Path $Dados ("celular-saude-{0}.html" -f (Get-Date -Format 'yyyy-MM-dd_HHmm'))
    [IO.File]::WriteAllText($arq, $sb.ToString(), (New-Object System.Text.UTF8Encoding($true)))
    Log "Saúde do celular importada ($(Html $j.nome))"
    $arq
}

# ================================================================== modo ação (processo separado)
if ($Acao) {
    $saida = ''
    switch ($Acao) {
        'LimparRapido'   { $saida = Limpar }
        'LimparProfundo' { $saida = Limpar -Profundo }
        'LiberarRam'     { $saida = Liberar-Ram }
        'Relatorio'      { $arq = Gerar-Relatorio; $saida = "Relatório pronto: $arq"; if (-not $Silencioso) { Start-Process $arq } }
        'RelatorioTecnico' { $arq = Gerar-RelatorioTecnico; $saida = "Relatório técnico pronto: $arq"; if (-not $Silencioso) { Start-Process $arq } }
        'Celular'        { try { $arq = Gerar-HtmlCelular $Arquivo; $saida = "Saúde do celular pronta: $arq"; if (-not $Silencioso) { Start-Process $arq } } catch { $saida = "Não consegui ler o arquivo do celular: $($_.Exception.Message)" } }
        'PaginacaoAuto'  {
            $cs = Get-CimInstance Win32_ComputerSystem
            Set-CimInstance -InputObject $cs -Property @{ AutomaticManagedPagefile = $true }
            Log 'Arquivo de paginação passou para automático'
            $saida = 'Arquivo de paginação agora é automático. Vale a partir da próxima reinicialização.'
        }
        'Verificar'      {
            Write-Host 'Verificando arquivos do Windows (pode levar 15-30 min)...' -ForegroundColor Cyan
            dism /Online /Cleanup-Image /RestoreHealth
            sfc /scannow
            Log 'Verificação SFC + DISM executada'
            Read-Host 'Pronto. Aperte Enter para fechar'
            $saida = 'Verificação do sistema concluída (veja a janela).'
        }
    }
    [IO.File]::WriteAllText($Resultado, "$saida", (New-Object System.Text.UTF8Encoding($true)))
    exit
}

# ================================================================== interface (botão + painel)
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing, Microsoft.VisualBasic

# instância única
$mutex = New-Object System.Threading.Mutex($false, 'Local\PCSaudeBotao')
# Já aberto: o segundo clique no atalho pede para o que está rodando mostrar o painel (antes não fazia nada).
$abrirSinal = New-Object System.Threading.EventWaitHandle($false, 'AutoReset', 'Local\PCSaudeAbrir')
if (-not $mutex.WaitOne(0)) { [void]$abrirSinal.Set(); exit }

$cfg = Ler-Config
$tela = [System.Windows.SystemParameters]::WorkArea   # tela principal (só para a posição padrão)
$script:podeSair = [bool]$cfg.podeSairDaTela
# x = -1 e y = -1 = nunca foi arrastado. Posição negativa agora é válida (tela de cima / meio escondido na borda).
if ([double]$cfg.x -eq -1 -and [double]$cfg.y -eq -1) { $cfg.x = $tela.Right - 80; $cfg.y = $tela.Top + [int]($tela.Height * 0.45) }

[xml]$xBotao = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent" Topmost="True" ShowInTaskbar="False"
        Width="64" Height="64" ResizeMode="NoResize" ShowActivated="False">
  <Grid x:Name="G" Cursor="Hand" Opacity="0.82">
   <Grid x:Name="Bola">
    <Ellipse Fill="#E6141A24" Stroke="#33FFFFFF" StrokeThickness="1"/>
    <Path x:Name="Anel" StrokeThickness="5" Stroke="#3DDC84" StrokeStartLineCap="Round" StrokeEndLineCap="Round"/>
    <StackPanel VerticalAlignment="Center" HorizontalAlignment="Center">
      <TextBlock x:Name="TxtRam" Text="--%" Foreground="White" FontSize="15" FontWeight="Bold" HorizontalAlignment="Center" FontFamily="Segoe UI"/>
      <TextBlock x:Name="TxtSub" Text="RAM" Foreground="#99FFFFFF" FontSize="9" HorizontalAlignment="Center" FontFamily="Segoe UI"/>
    </StackPanel>
    <Ellipse x:Name="Alerta" Width="14" Height="14" Fill="#FF5C5C" Stroke="#141A24" StrokeThickness="2" HorizontalAlignment="Right" VerticalAlignment="Top" Visibility="Collapsed"/>
    <Ellipse x:Name="AnelCpu" Stroke="#FF3B3B" StrokeThickness="2" Visibility="Collapsed" IsHitTestVisible="False"/>
   </Grid>
    <Border x:Name="Faixa" Width="8" Height="64" HorizontalAlignment="Right" VerticalAlignment="Top" CornerRadius="3" Background="#3DDC84" Visibility="Collapsed"/>
  </Grid>
</Window>
'@

[xml]$xPainel = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="PC Saúde" WindowStyle="None" AllowsTransparency="True" Background="Transparent" Topmost="True" ShowInTaskbar="True"
        Width="440" Height="720" ResizeMode="NoResize">
  <Window.Resources>
    <Style TargetType="Button">
      <Setter Property="Foreground" Value="White"/><Setter Property="Background" Value="#232B3A"/><Setter Property="BorderThickness" Value="0"/>
      <Setter Property="Padding" Value="10,7"/><Setter Property="Margin" Value="0,0,6,6"/><Setter Property="FontSize" Value="12.5"/><Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="Button">
        <Border x:Name="b" Background="{TemplateBinding Background}" CornerRadius="6" Padding="{TemplateBinding Padding}"><ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/></Border>
        <ControlTemplate.Triggers><Trigger Property="IsMouseOver" Value="True"><Setter TargetName="b" Property="Opacity" Value="0.8"/></Trigger>
        <Trigger Property="IsEnabled" Value="False"><Setter TargetName="b" Property="Opacity" Value="0.4"/></Trigger></ControlTemplate.Triggers>
      </ControlTemplate></Setter.Value></Setter>
    </Style>
    <Style TargetType="TextBlock"><Setter Property="Foreground" Value="#E6E9EF"/><Setter Property="FontFamily" Value="Segoe UI"/></Style>
  </Window.Resources>
  <Border Background="#F0101520" CornerRadius="12" BorderBrush="#2A3346" BorderThickness="1">
    <DockPanel Margin="16,12,16,14">
      <DockPanel DockPanel.Dock="Top" x:Name="Topo" Background="Transparent">
        <Button x:Name="BtFechar" Content="✕" DockPanel.Dock="Right" Background="Transparent" Padding="6,2" Margin="0"/>
        <TextBlock Text="PC Saúde" FontSize="18" FontWeight="SemiBold"/>
      </DockPanel>
      <StackPanel DockPanel.Dock="Top" Margin="0,10,0,0" x:Name="Status"/>
      <TextBlock DockPanel.Dock="Top" Text="LIMPEZA" Foreground="#8A93A6" FontSize="11" Margin="0,10,0,6"/>
      <WrapPanel DockPanel.Dock="Top">
        <Button x:Name="BtRapida" Content="🧹 Limpeza rápida" Background="#1F6F4A"/>
        <Button x:Name="BtProfunda" Content="🧽 Limpeza profunda (admin)"/>
        <Button x:Name="BtRam" Content="⚡ Liberar RAM"/>
      </WrapPanel>
      <TextBlock DockPanel.Dock="Top" Text="SAÚDE" Foreground="#8A93A6" FontSize="11" Margin="0,6,0,6"/>
      <WrapPanel DockPanel.Dock="Top">
        <Button x:Name="BtRelatorio" Content="📋 Relatório de saúde + upgrades" Background="#24528F"/>
        <Button x:Name="BtTecnico" Content="🔬 Relatório técnico (peças)" Background="#24528F"/>
        <Button x:Name="BtCelular" Content="📱 Saúde do celular"/>
        <Button x:Name="BtPerfmon" Content="🩺 Diagnóstico do Windows"/>
        <Button x:Name="BtConfiab" Content="📈 Histórico de travamentos"/>
        <Button x:Name="BtSfc" Content="🛠 Reparar Windows"/>
        <Button x:Name="BtDefender" Content="🛡 Varredura Defender"/>
        <Button x:Name="BtMemTeste" Content="🧠 Testar RAM"/>
      </WrapPanel>
      <TextBlock DockPanel.Dock="Top" Text="AJUSTES RÁPIDOS" Foreground="#8A93A6" FontSize="11" Margin="0,6,0,6"/>
      <WrapPanel DockPanel.Dock="Top">
        <Button x:Name="BtEnergia" Content="🔋 Alto desempenho"/>
        <Button x:Name="BtPagina" Content="📄 Paginação automática"/>
        <Button x:Name="BtInicio" Content="🚀 Apps na inicialização"/>
        <Button x:Name="BtArmaz" Content="💾 Sensor de Armazenamento"/>
        <Button x:Name="BtGerTarefas" Content="📊 Gerenciador de Tarefas"/>
      </WrapPanel>
      <TextBlock DockPanel.Dock="Bottom" x:Name="TxtRes" TextWrapping="Wrap" Foreground="#A9B3C6" FontSize="12" Margin="0,8,0,0" MaxHeight="110"/>
      <TextBlock DockPanel.Dock="Top" Text="PROGRAMAS INTEGRADOS" Foreground="#8A93A6" FontSize="11" Margin="0,6,0,6"/>
      <ScrollViewer VerticalScrollBarVisibility="Auto"><StackPanel x:Name="ListaFerr"/></ScrollViewer>
    </DockPanel>
  </Border>
</Window>
'@

$botao  = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xBotao))
$painel = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xPainel))
function N($w, $n) { $w.FindName($n) }
$botao.Left = [double]$cfg.x; $botao.Top = [double]$cfg.y

# ---- posição do botão: o limite é a UNIÃO de todas as telas (pode ficar na emenda entre duas);
#      fora de tudo, pode ficar até 90% escondido na borda. Unidades: WPF usa DIPs, o Windows usa pixels -> divide pela escala.
$script:FracFora = 0.9
function Frac-Atual { if ($script:podeSair) { $script:FracFora } else { 0 } }
function Get-Escala {
    $ps = [System.Windows.PresentationSource]::FromVisual($botao)
    if ($ps -and $ps.CompositionTarget) { return $ps.CompositionTarget.TransformToDevice.M11 }
    $g = [System.Drawing.Graphics]::FromHwnd([IntPtr]::Zero); try { $g.DpiX / 96 } finally { $g.Dispose() }
}
function Get-Telas([switch]$AreaUtil) {
    $k = Get-Escala
    foreach ($s in [System.Windows.Forms.Screen]::AllScreens) {
        $r = if ($AreaUtil) { $s.WorkingArea } else { $s.Bounds }
        New-Object System.Windows.Rect ($r.X / $k), ($r.Y / $k), ($r.Width / $k), ($r.Height / $k)
    }
}
function Esquecer-Telas {
    # o WinForms guarda a lista de telas em cache; zera para enxergar monitor ligado/desligado na hora
    try { [System.Windows.Forms.Screen].GetField('screens', [Reflection.BindingFlags]'NonPublic,Static').SetValue($null, $null) } catch {}
}
function Area-Visivel([double]$x, [double]$y) {
    # quanto do botão aparece (0..1) e o centro da parte visível, relativo ao botão
    $w = $botao.Width; $h = $botao.Height; $a = 0.0; $cx = 0.0; $cy = 0.0
    foreach ($t in (Get-Telas)) {
        $l = [math]::Max($x, $t.Left); $r = [math]::Min($x + $w, $t.Right)
        $tp = [math]::Max($y, $t.Top); $b = [math]::Min($y + $h, $t.Bottom)
        if ($r -gt $l -and $b -gt $tp) { $ai = ($r - $l) * ($b - $tp); $a += $ai; $cx += $ai * ($l + $r) / 2; $cy += $ai * ($tp + $b) / 2 }
    }
    if ($a -gt 0) { $cx = $cx / $a - $x; $cy = $cy / $a - $y }
    @{ Frac = $a / ($w * $h); Cx = $cx; Cy = $cy }
}
function Limitar-Pos([double]$x, [double]$y, [double]$frac) {
    # frac = fração que pode ficar fora (0 = inteiro dentro da área útil de uma tela). Leva ao ponto permitido mais próximo.
    $w = $botao.Width; $h = $botao.Height
    $telas = if ($frac -gt 0) { @(Get-Telas) } else { @(Get-Telas -AreaUtil) }
    $melhor = @($x, $y); $dist = [double]::MaxValue
    foreach ($t in $telas) {
        $nx = [math]::Min([math]::Max($x, $t.Left - $frac * $w), $t.Right - (1 - $frac) * $w)
        $ny = [math]::Min([math]::Max($y, $t.Top - $frac * $h), $t.Bottom - (1 - $frac) * $h)
        $d = ($nx - $x) * ($nx - $x) + ($ny - $y) * ($ny - $y)
        if ($d -lt $dist) { $dist = $d; $melhor = @($nx, $ny) }
    }
    $melhor
}
function Atualizar-Faixa {
    # Até 50% fora da união das telas: bola normal com o % (pode ficar cortada).
    # Mais de 50% fora: a bola some e vira uma faixa colada na beirada da tela (cor do anel; vermelha com CPU alta).
    $f = N $botao 'Faixa'; $bola = N $botao 'Bola'; $w = $botao.Width; $h = $botao.Height
    $v = Area-Visivel $botao.Left $botao.Top
    if ($v.Frac -ge 0.5 -or $v.Frac -le 0) { $f.Visibility = 'Collapsed'; $bola.Visibility = 'Visible'; return }
    $dx = $v.Cx - $w / 2; $dy = $v.Cy - $h / 2
    if ([math]::Abs($dx) -ge [math]::Abs($dy)) {
        $e = [math]::Max(1, $v.Frac * $w); $fw = [math]::Min(8, $e); $m = $e - $fw   # e = largura visível; a faixa encosta na beirada
        $f.Width = $fw; $f.Height = $h; $f.VerticalAlignment = 'Top'
        if ($dx -gt 0) { $f.HorizontalAlignment = 'Right'; $f.Margin = "0,0,$m,0" } else { $f.HorizontalAlignment = 'Left'; $f.Margin = "$m,0,0,0" }
    } else {
        $e = [math]::Max(1, $v.Frac * $h); $fh = [math]::Min(8, $e); $m = $e - $fh
        $f.Width = $w; $f.Height = $fh; $f.HorizontalAlignment = 'Left'
        if ($dy -gt 0) { $f.VerticalAlignment = 'Bottom'; $f.Margin = "0,0,0,$m" } else { $f.VerticalAlignment = 'Top'; $f.Margin = "0,$m,0,0" }
    }
    $bola.Visibility = 'Collapsed'; $f.Visibility = 'Visible'
}
function Por-Em([double[]]$p) { $botao.Left = $p[0]; $botao.Top = $p[1]; Atualizar-Faixa }
function Salvar-Pos {
    $c = Ler-Config; $c.x = [math]::Round($botao.Left); $c.y = [math]::Round($botao.Top)
    if ($c.x -eq -1 -and $c.y -eq -1) { $c.x = -2 }   # -1,-1 é reservado para "posição padrão"
    Salvar-Config $c
}
function Conferir-Pos([switch]$Abrindo) {
    # monitor desligado / resolução mudou: se sumiu de todas as telas, volta inteiro para a borda mais próxima
    Esquecer-Telas
    $x = $botao.Left; $y = $botao.Top
    $n = if ((Area-Visivel $x $y).Frac -le 0) { Limitar-Pos $x $y 0 } else { Limitar-Pos $x $y (Frac-Atual) }
    if ([math]::Abs($n[0] - $x) + [math]::Abs($n[1] - $y) -gt 0.5) { Por-Em $n; if (-not $Abrindo) { Salvar-Pos } } else { Atualizar-Faixa }
}
# a janela já existe (DPI conhecido) mas ainda não apareceu: põe na posição salva, corrigida se preciso
$botao.Add_SourceInitialized({ Conferir-Pos -Abrindo })
function Tela-Do-Botao {
    $cx = $botao.Left + $botao.Width / 2; $cy = $botao.Top + $botao.Height / 2
    $melhor = $tela; $dist = [double]::MaxValue
    foreach ($t in (Get-Telas -AreaUtil)) {
        $dx = [math]::Max(0, [math]::Max($t.Left - $cx, $cx - $t.Right)); $dy = [math]::Max(0, [math]::Max($t.Top - $cy, $cy - $t.Bottom))
        $d = $dx * $dx + $dy * $dy; if ($d -lt $dist) { $dist = $d; $melhor = $t }
    }
    $melhor
}

$conv = New-Object System.Windows.Media.BrushConverter
function Cor($hex) { $conv.ConvertFromString($hex) }

function Desenhar-Anel([double]$pct, [string]$cor) {
    $pct = [math]::Min(99.9, [math]::Max(0.1, $pct))
    $r = 28.5; $cx = 32; $cy = 32
    $ang = 2 * [math]::PI * $pct / 100
    $x = $cx + $r * [math]::Sin($ang); $y = $cy - $r * [math]::Cos($ang)
    $grande = if ($pct -gt 50) { 1 } else { 0 }
    $inv = [Globalization.CultureInfo]::InvariantCulture
    $geo = [string]::Format($inv, 'M {0},{1} A {2},{2} 0 {3} 1 {4:0.##},{5:0.##}', $cx, ($cy - $r), $r, $grande, $x, $y)
    $p = N $botao 'Anel'
    $p.Data = [System.Windows.Media.Geometry]::Parse($geo)
    $p.Stroke = Cor $cor
}

$ci = New-Object Microsoft.VisualBasic.Devices.ComputerInfo
$cpuC = $null
try { $cpuC = New-Object System.Diagnostics.PerformanceCounter('Processor', '% Processor Time', '_Total'); [void]$cpuC.NextValue() } catch { $cpuC = $null }
$script:alertas = @()
$script:ramPct = 0; $script:cpuPct = 0

function Atualizar {
    $tot = [double]$ci.TotalPhysicalMemory; $liv = [double]$ci.AvailablePhysicalMemory
    $script:ramPct = [math]::Round(100 * (1 - $liv / $tot))
    if ($cpuC) { $script:cpuPct = [math]::Round($cpuC.NextValue()) }
    $cor = if ($script:ramPct -ge 88) { '#FF5C5C' } elseif ($script:ramPct -ge 75) { '#F5D547' } else { '#3DDC84' }
    # CPU alta: anel vermelho por fora; a faixa da borda (botão cortado) fica vermelha também
    $cpuAlta = $script:cpuPct -ge 85
    (N $botao 'AnelCpu').Visibility = if ($cpuAlta) { 'Visible' } else { 'Collapsed' }
    (N $botao 'Faixa').Background = Cor $(if ($cpuAlta) { '#FF3B3B' } else { $cor })
    (N $botao 'TxtRam').Text = "$($script:ramPct)%"
    if (-not ($script:proc -and -not $script:proc.HasExited)) { (N $botao 'TxtSub').Text = "CPU $($script:cpuPct)%" }
    Desenhar-Anel $script:ramPct $cor
    (N $botao 'Alerta').Visibility = if ($script:alertas.Count) { 'Visible' } else { 'Collapsed' }
    $tip = "PC Saúde`nRAM $($script:ramPct)% ($(Fmt ($tot-$liv)) de $(Fmt $tot))`nCPU $($script:cpuPct)%`nClique: painel · Arraste: mover · Botão direito: menu"
    if ($script:alertas.Count) { $tip += "`n`n⚠ " + ($script:alertas -join "`n⚠ ") }
    $botao.ToolTip = $tip
    $botao.Topmost = $false; $botao.Topmost = $true
}

function Barra($rotulo, $pct, $txt) {
    $g = New-Object System.Windows.Controls.Grid; $g.Margin = '0,0,0,6'
    $c1 = New-Object System.Windows.Controls.ColumnDefinition; $c1.Width = '70'
    $c2 = New-Object System.Windows.Controls.ColumnDefinition
    $c3 = New-Object System.Windows.Controls.ColumnDefinition; $c3.Width = 'Auto'
    $g.ColumnDefinitions.Add($c1); $g.ColumnDefinitions.Add($c2); $g.ColumnDefinitions.Add($c3)
    $t = New-Object System.Windows.Controls.TextBlock; $t.Text = $rotulo; $t.Foreground = Cor '#A9B3C6'; $t.FontSize = 12
    $b = New-Object System.Windows.Controls.ProgressBar; $b.Value = $pct; $b.Height = 8; $b.Margin = '4,0,8,0'; $b.BorderThickness = 0
    $b.Background = Cor '#222838'; $b.Foreground = Cor $(if ($pct -ge 90) { '#FF5C5C' } elseif ($pct -ge 80) { '#F5D547' } else { '#3DDC84' })
    $v = New-Object System.Windows.Controls.TextBlock; $v.Text = $txt; $v.FontSize = 12; $v.Foreground = Cor '#E6E9EF'
    [System.Windows.Controls.Grid]::SetColumn($b, 1); [System.Windows.Controls.Grid]::SetColumn($v, 2)
    [void]$g.Children.Add($t); [void]$g.Children.Add($b); [void]$g.Children.Add($v)
    $g
}

function Montar-Status {
    $s = N $painel 'Status'; $s.Children.Clear()
    $tot = [double]$ci.TotalPhysicalMemory; $liv = [double]$ci.AvailablePhysicalMemory
    [void]$s.Children.Add((Barra 'RAM' $script:ramPct "$(Fmt ($tot-$liv)) / $(Fmt $tot)"))
    $os = Get-CimInstance Win32_OperatingSystem
    $pc = [math]::Round(100 * (1 - $os.FreeVirtualMemory / $os.TotalVirtualMemorySize))
    [void]$s.Children.Add((Barra 'RAM+pag.' $pc "$pc% do limite"))
    [void]$s.Children.Add((Barra 'CPU' $script:cpuPct "$($script:cpuPct)%"))
    foreach ($v in (Get-Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 'Fixed' -and $_.Size -gt 0 } | Sort-Object DriveLetter)) {
        $u = [math]::Round(100 * (1 - $v.SizeRemaining / $v.Size))
        [void]$s.Children.Add((Barra "Disco $($v.DriveLetter):" $u "$(Fmt $v.SizeRemaining) livres"))
    }
    $info = New-Object System.Windows.Controls.TextBlock; $info.FontSize = 11.5; $info.Foreground = Cor '#8A93A6'; $info.TextWrapping = 'Wrap'
    $c = Ler-Config
    $rj = Join-Path $Dados 'ultimo-relatorio.json'
    $txtRel = if (Test-Path $rj) { $j = Get-Content $rj -Raw | ConvertFrom-Json; "Último relatório: nota $($j.nota)/100 em $($j.quando)" } else { 'Nenhum relatório ainda.' }
    $info.Text = "Última limpeza: $($c.ultimaLimpeza)   ·   $txtRel"
    if ($script:alertas.Count) { $info.Text += "`n⚠ " + ($script:alertas -join "`n⚠ "); $info.Foreground = Cor '#FF9F43' }
    [void]$s.Children.Add($info)
}

function Montar-Ferramentas {
    $script:CacheUninstall = $null
    $l = N $painel 'ListaFerr'; $l.Children.Clear()
    foreach ($f in (Get-Ferramentas)) {
        $exe = Achar-Ferramenta $f
        $b = New-Object System.Windows.Controls.Border; $b.Background = Cor '#171D29'; $b.CornerRadius = '6'; $b.Padding = '10,6'; $b.Margin = '0,0,0,5'
        $dp = New-Object System.Windows.Controls.DockPanel
        $bt = New-Object System.Windows.Controls.Button; $bt.Margin = '8,0,0,0'; $bt.Padding = '10,4'; $bt.VerticalAlignment = 'Center'
        [System.Windows.Controls.DockPanel]::SetDock($bt, 'Right')
        if ($exe) { $bt.Content = 'Abrir'; $bt.Background = Cor '#1F6F4A'; $bt.Tag = $exe; $bt.Add_Click({ Start-Process $this.Tag }) }
        else {
            $bt.Content = 'Instalar'; $bt.Tag = $f.Id
            $bt.Add_Click({
                $id = $this.Tag
                Start-Process powershell.exe -ArgumentList "-NoProfile -Command `"Write-Host 'Instalando $id pelo winget...' -Fore Cyan; winget install --id $id -e --accept-package-agreements --accept-source-agreements; Read-Host 'Pronto. Enter para fechar'`""
                (N $painel 'TxtRes').Text = "Instalando $id numa janela separada. Depois feche e abra o painel para atualizar a lista."
            })
        }
        $sp = New-Object System.Windows.Controls.StackPanel
        $t1 = New-Object System.Windows.Controls.TextBlock; $t1.Text = "$($f.Nome)  ·  $($f.Tipo)$(if($exe){'  ✓'})"; $t1.FontWeight = 'SemiBold'; $t1.FontSize = 12.5
        if ($exe) { $t1.Foreground = Cor '#3DDC84' }
        $t2 = New-Object System.Windows.Controls.TextBlock; $t2.Text = $f.Desc; $t2.TextWrapping = 'Wrap'; $t2.FontSize = 11; $t2.Foreground = Cor '#8A93A6'
        [void]$sp.Children.Add($t1); [void]$sp.Children.Add($t2)
        [void]$dp.Children.Add($bt); [void]$dp.Children.Add($sp)
        $b.Child = $dp
        [void]$l.Children.Add($b)
    }
}

# ---- rodar ações em segundo plano sem travar o botão
$script:proc = $null
$botoesAcao = 'BtRapida', 'BtProfunda', 'BtRam', 'BtRelatorio', 'BtTecnico', 'BtPagina'
function Rodar-Acao([string]$acao, [switch]$Admin, [string]$aviso) {
    if ($script:proc -and -not $script:proc.HasExited) { (N $painel 'TxtRes').Text = 'Espere a tarefa atual terminar...'; return }
    Remove-Item $Resultado -Force -EA SilentlyContinue
    $argv = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`" -Acao $acao"
    try {
        if ($Admin) { $script:proc = Start-Process powershell.exe -ArgumentList $argv -Verb RunAs -WindowStyle Hidden -PassThru -ErrorAction Stop }
        else { $script:proc = Start-Process powershell.exe -ArgumentList $argv -WindowStyle Hidden -PassThru -ErrorAction Stop }
    } catch { (N $painel 'TxtRes').Text = 'Cancelado (a permissão de administrador foi negada).'; return }
    foreach ($n in $botoesAcao) { (N $painel $n).IsEnabled = $false }
    (N $painel 'TxtRes').Text = $aviso
    (N $botao 'TxtSub').Text = 'limpando'
}
function Checar-Proc {
    if ($script:proc -and $script:proc.HasExited) {
        $script:proc = $null
        foreach ($n in $botoesAcao) { (N $painel $n).IsEnabled = $true }
        $txt = if (Test-Path $Resultado) { Get-Content $Resultado -Raw -Encoding UTF8 } else { 'Terminou.' }
        (N $painel 'TxtRes').Text = $txt
        $script:alertas = @(Checar-Alertas)
        if ($painel.IsVisible) { Montar-Status }
        $script:notif.BalloonTipTitle = 'PC Saúde'; $script:notif.BalloonTipText = (($txt -split "`n")[0]).Trim(); $script:notif.ShowBalloonTip(4000)
    }
}

# ---- eventos do painel
(N $painel 'BtFechar').Add_Click({ $painel.Hide() })
(N $painel 'Topo').Add_MouseLeftButtonDown({ $painel.DragMove() })
(N $painel 'BtRapida').Add_Click({ Rodar-Acao 'LimparRapido' -aviso 'Limpando temporários, caches, lixeira e DNS...' })
(N $painel 'BtProfunda').Add_Click({ Rodar-Acao 'LimparProfundo' -Admin -aviso 'Limpeza profunda rodando (Windows Update, Limpeza de Disco, DISM, CCleaner/BleachBit se instalados). Pode levar vários minutos...' })
(N $painel 'BtRam').Add_Click({ Rodar-Acao 'LiberarRam' -Admin -aviso 'Liberando memória...' })
(N $painel 'BtRelatorio').Add_Click({ Rodar-Acao 'Relatorio' -Admin -aviso 'Analisando hardware, discos, erros do Windows e montando recomendações (30-60 s)...' })
(N $painel 'BtTecnico').Add_Click({ Rodar-Acao 'RelatorioTecnico' -Admin -aviso 'Lendo as peças com o CPU-Z e o Windows e montando as abas Simples e Técnico (1-2 min)...' })
(N $painel 'BtCelular').Add_Click({ Abrir-Celular })
(N $painel 'BtPagina').Add_Click({ Rodar-Acao 'PaginacaoAuto' -Admin -aviso 'Ajustando o arquivo de paginação...' })
(N $painel 'BtPerfmon').Add_Click({ Start-Process perfmon.exe '/report'; (N $painel 'TxtRes').Text = 'O Windows coleta dados por 60 s e abre o Relatório de Diagnóstico do Sistema oficial.' })
(N $painel 'BtConfiab').Add_Click({ Start-Process perfmon.exe '/rel' })
(N $painel 'BtSfc').Add_Click({ try { Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$Script`" -Acao Verificar" -Verb RunAs } catch {} })
(N $painel 'BtDefender').Add_Click({ try { Start-Process powershell.exe -ArgumentList '-NoProfile -Command "Write-Host Varredura rapida do Windows Defender... -Fore Cyan; Start-MpScan -ScanType QuickScan; Get-MpThreatDetection | Select-Object -First 10 | Format-List; Read-Host Pronto. Enter para fechar"' -Verb RunAs } catch {} })
(N $painel 'BtMemTeste').Add_Click({ Start-Process mdsched.exe; (N $painel 'TxtRes').Text = 'O Diagnóstico de Memória do Windows testa a RAM na próxima reinicialização (10-20 min).' })
(N $painel 'BtEnergia').Add_Click({
    Start-Process powercfg.exe '/setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c' -WindowStyle Hidden -Wait
    Log 'Plano de energia: Alto desempenho'
    (N $painel 'TxtRes').Text = 'Alto desempenho ativado (melhor para áudio sem estalos). Para voltar: Painel de Controle > Opções de Energia > Equilibrado.'
})
(N $painel 'BtInicio').Add_Click({ Start-Process 'ms-settings:startupapps' })
(N $painel 'BtArmaz').Add_Click({ Start-Process 'ms-settings:storagesense' })
(N $painel 'BtGerTarefas').Add_Click({ Start-Process taskmgr.exe })
$painel.Add_Closing({ param($s, $e) $e.Cancel = $true; $painel.Hide() })

function Abrir-Celular {
    $dlg = New-Object Microsoft.Win32.OpenFileDialog
    $dlg.Title = 'Escolha o celular-saude.json exportado pelo app do celular'
    $dlg.Filter = 'Saúde do celular (*.json)|*.json'
    $dl = Join-Path $env:USERPROFILE 'Downloads'; if (Test-Path $dl) { $dlg.InitialDirectory = $dl }
    if (-not $dlg.ShowDialog()) { return }
    try { $arq = Gerar-HtmlCelular $dlg.FileName; Start-Process $arq; (N $painel 'TxtRes').Text = "Saúde do celular aberta no navegador. Cópia em $(Join-Path $Dados 'celular-saude.json')." }
    catch { (N $painel 'TxtRes').Text = "Não consegui ler esse arquivo: $($_.Exception.Message)" }
}
function Mostrar-Painel {
    if ($painel.IsVisible) { $painel.Hide(); return }
    Montar-Status; Montar-Ferramentas
    $wa = Tela-Do-Botao   # abre na tela onde o botão está (de cima ou de baixo)
    $x = $botao.Left - $painel.Width - 8; if ($x -lt $wa.Left) { $x = $botao.Left + 72 }
    $x = [math]::Min([math]::Max($wa.Left, $x), $wa.Right - $painel.Width)
    $y = [math]::Min([math]::Max($wa.Top, $botao.Top - 200), $wa.Bottom - $painel.Height)
    $painel.Left = $x; $painel.Top = $y
    $painel.Show(); [void]$painel.Activate()
}

# ---- eventos do botão: clique abre painel, arrastar move
# (arraste próprio em vez de DragMove: assim o limite é nosso — união das telas + até 90% fora)
$script:arr = $null
$botao.Add_MouseLeftButtonDown({ param($s, $e)
    $p = [System.Windows.Forms.Cursor]::Position
    $script:arr = @{ Mx = $p.X; My = $p.Y; L = $botao.Left; T = $botao.Top; Moveu = $false }
    [void]$botao.CaptureMouse(); $e.Handled = $true
})
$botao.Add_MouseMove({
    if (-not $script:arr) { return }
    $p = [System.Windows.Forms.Cursor]::Position; $k = Get-Escala
    $dx = ($p.X - $script:arr.Mx) / $k; $dy = ($p.Y - $script:arr.My) / $k
    if (-not $script:arr.Moveu -and [math]::Abs($dx) + [math]::Abs($dy) -lt 4) { return }
    $script:arr.Moveu = $true
    Por-Em (Limitar-Pos ($script:arr.L + $dx) ($script:arr.T + $dy) (Frac-Atual))
})
$botao.Add_MouseLeftButtonUp({
    if (-not $script:arr) { return }
    $moveu = $script:arr.Moveu; $script:arr = $null; $botao.ReleaseMouseCapture()
    if ($moveu) { Salvar-Pos } else { Mostrar-Painel }
})
$botao.Add_LostMouseCapture({ if ($script:arr) { $m = $script:arr.Moveu; $script:arr = $null; if ($m) { Salvar-Pos } } })
$botao.Add_MouseEnter({ (N $botao 'G').Opacity = 1 })
$botao.Add_MouseLeave({ (N $botao 'G').Opacity = 0.82 })

# menu do botão direito
$menu = New-Object System.Windows.Controls.ContextMenu
function Item($txt, $acao) { $m = New-Object System.Windows.Controls.MenuItem; $m.Header = $txt; $m.Add_Click($acao); [void]$menu.Items.Add($m) }
Item 'Abrir painel' { Mostrar-Painel }
Item 'Limpeza rápida' { Rodar-Acao 'LimparRapido' -aviso 'Limpando...' }
Item 'Liberar RAM' { Rodar-Acao 'LiberarRam' -Admin -aviso 'Liberando memória...' }
Item 'Relatório de saúde' { Rodar-Acao 'Relatorio' -Admin -aviso 'Gerando relatório...' }
Item '🔬 Relatório técnico (peças)' { Rodar-Acao 'RelatorioTecnico' -Admin -aviso 'Gerando relatório técnico...' }
Item '📱 Saúde do celular' { Abrir-Celular }
Item 'Esconder por 1 hora' { $botao.Hide(); $script:voltarEm = (Get-Date).AddHours(1) }
Item 'Esconder até clicar no ícone da bandeja' { $botao.Hide(); $script:voltarEm = $null }
$miSair = New-Object System.Windows.Controls.MenuItem
$miSair.Header = 'Pode sair da tela (até 90% escondido na borda)'; $miSair.IsCheckable = $true; $miSair.IsChecked = $script:podeSair
$miSair.Add_Click({
    $script:podeSair = $miSair.IsChecked
    $c = Ler-Config; $c.podeSairDaTela = $script:podeSair; Salvar-Config $c
    Por-Em (Limitar-Pos $botao.Left $botao.Top (Frac-Atual)); Salvar-Pos   # desligou: puxa o botão inteiro para dentro
})
[void]$menu.Items.Add($miSair)
[void]$menu.Items.Add((New-Object System.Windows.Controls.Separator))
Item 'Sair do PC Saúde' { $script:notif.Visible = $false; [System.Windows.Application]::Current.Shutdown() }
$botao.ContextMenu = $menu

# ícone na bandeja (para reaparecer quando escondido)
$script:notif = New-Object System.Windows.Forms.NotifyIcon
$script:notif.Icon = [System.Drawing.SystemIcons]::Shield
$script:notif.Text = 'PC Saúde'
$script:notif.Visible = $true
$script:notif.Add_MouseClick({ $script:voltarEm = $null; $botao.Show(); $botao.Topmost = $true; Mostrar-Painel })

# timers
$script:voltarEm = $null
$t1 = New-Object System.Windows.Threading.DispatcherTimer; $t1.Interval = [TimeSpan]::FromSeconds(2)
$t1.Add_Tick({
    Atualizar; Checar-Proc
    if (-not $script:arr -and $botao.IsVisible) { Conferir-Pos }   # monitor desligado/religado com o botão aberto
    if ($script:voltarEm -and (Get-Date) -ge $script:voltarEm) { $script:voltarEm = $null; $botao.Show() }
    if ($abrirSinal.WaitOne(0)) { $script:voltarEm = $null; $botao.Show(); $botao.Topmost = $true; Mostrar-Painel }
})
$t2 = New-Object System.Windows.Threading.DispatcherTimer; $t2.Interval = [TimeSpan]::FromMinutes(15)
$t2.Add_Tick({
    $novos = @(Checar-Alertas)
    if ($novos.Count -gt $script:alertas.Count) { $script:notif.BalloonTipTitle = 'PC Saúde: atenção'; $script:notif.BalloonTipText = ($novos -join "`n"); $script:notif.ShowBalloonTip(8000) }
    $script:alertas = $novos
})

$botao.Add_Loaded({
    Atualizar
    $script:alertas = @(Checar-Alertas)
    # limpeza rápida automática se a última foi há mais de N dias
    $c = Ler-Config
    $ult = [datetime]::MinValue; [void][datetime]::TryParse("$($c.ultimaLimpeza)", [ref]$ult)
    if ([int]$c.limpezaAutoDias -gt 0 -and ((Get-Date) - $ult).TotalDays -ge [int]$c.limpezaAutoDias) {
        Rodar-Acao 'LimparRapido' -aviso 'Limpeza automática semanal...'
    }
    $t1.Start(); $t2.Start()
})

$app = New-Object System.Windows.Application
$app.ShutdownMode = 'OnExplicitShutdown'
[void]$app.Run($botao)
$script:notif.Visible = $false
$script:notif.Dispose()
