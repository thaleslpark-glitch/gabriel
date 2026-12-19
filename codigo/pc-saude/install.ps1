# Instala o PC Saúde: atalho na Inicialização do Windows + atalho na Área de Trabalho, e abre o botão.
$pasta = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbs = Join-Path $pasta 'PCSaude.vbs'
Get-ChildItem $pasta -Filter *.ps1 | Unblock-File
$sh = New-Object -ComObject WScript.Shell
foreach ($destino in @([Environment]::GetFolderPath('Startup'), [Environment]::GetFolderPath('Desktop'))) {
    $lnk = $sh.CreateShortcut((Join-Path $destino 'PC Saúde.lnk'))
    $lnk.TargetPath = "$env:windir\System32\wscript.exe"
    $lnk.Arguments = "`"$vbs`""
    $lnk.WorkingDirectory = $pasta
    $lnk.IconLocation = "$env:windir\System32\shell32.dll,22"
    $lnk.Description = 'Botão flutuante de limpeza e saúde do PC'
    $lnk.Save()
}
Start-Process wscript.exe -ArgumentList "`"$vbs`""
Write-Host 'PC Saúde instalado: abre sozinho com o Windows e tem atalho na Área de Trabalho.' -ForegroundColor Green
