# OraculoX Windows | Grave DJ para VoiceMeeter Standard x64.
# Nao modifica o Discord nem instala plugins.
[CmdletBinding()]
param([string]$LicenseCode,[string]$DiscordId,[switch]$UpdateOnly,[switch]$NoRestart,[switch]$VerificarPacote)
& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    $url = 'https://raw.githubusercontent.com/rafaelkuhldeoliveira-max/discord-utis-mod-/3c9fcc0ccbd15878327dd32ab9d32d9cb8447838/distribuicao/windows/grave-dj/OraculoX-GraveDJ.exe.base64'
    $sha = '5394886abec120df6f592458def89734c8471e207087e76d3d7aa39add5f6c34'
    $licenseApi = 'https://painel-acessos-site-monitoramento.vercel.app/api/licenses/validate'
    $licenseDir = Join-Path $env:LOCALAPPDATA 'OraculoX'
    $licenseFile = Join-Path $licenseDir 'license-device.id'
    $discordIdPattern = '^\d{17,20}$'
    function Get-LicenseDeviceId {
        if (Test-Path -LiteralPath $licenseFile) {
            $saved = (Get-Content -LiteralPath $licenseFile -Raw -ErrorAction SilentlyContinue).Trim()
            if ($saved -match '^[0-9a-fA-F-]{36}$') { return $saved.ToLowerInvariant() }
        }
        New-Item -ItemType Directory -Force -Path $licenseDir | Out-Null
        $id = [guid]::NewGuid().ToString('D')
        Set-Content -LiteralPath $licenseFile -Value $id -Encoding ASCII -Force
        return $id
    }

    function Request-License {
        $code = $LicenseCode
        if ([string]::IsNullOrWhiteSpace($code)) { $code = Read-Host 'Digite a chave de acesso (4 letras e 4 numeros)' }
        $code = ([string]$code).Trim().ToLowerInvariant()
        $letters = ([regex]::Matches($code, '[a-z]')).Count
        $digits = ([regex]::Matches($code, '[0-9]')).Count
        if ($code.Length -ne 8 -or $code -notmatch '^[a-z0-9]+$' -or $letters -ne 4 -or $digits -ne 4) {
            throw 'Chave invalida: use exatamente 4 letras e 4 numeros.'
        }
        $discordId = $DiscordId
        if ([string]::IsNullOrWhiteSpace($discordId)) { $discordId = Read-Host 'Digite o Discord ID vinculado a chave' }
        $discordId = ([string]$discordId).Trim()
        if ($discordId -notmatch $discordIdPattern) {
            throw 'Discord ID invalido: use o ID numerico de 17 a 20 digitos.'
        }
        $payload = @{ code = $code; deviceId = (Get-LicenseDeviceId); discordId = $discordId } | ConvertTo-Json -Compress
        try {
            $answer = Invoke-RestMethod -UseBasicParsing -Method Post -Uri $licenseApi `
                -ContentType 'application/json' -Body $payload -TimeoutSec 20 -ErrorAction Stop
            $expires = [DateTimeOffset]::Parse([string]$answer.expiresAt)
            if ($answer.active -ne $true -or $expires -le [DateTimeOffset]::UtcNow -or [string]::IsNullOrWhiteSpace([string]$answer.sessionToken)) {
                throw 'A chave foi recusada ou esta vencida.'
            }
            Write-Host ('Chave validada; expira em ' + $expires.ToLocalTime().ToString('dd/MM/yyyy HH:mm')) -ForegroundColor Green
        } catch {
            $message = $_.ErrorDetails.Message
            if ([string]::IsNullOrWhiteSpace($message)) { $message = $_.Exception.Message }
            throw ('Falha na validacao da chave: ' + $message)
        }
    }


    function Confirmar-Hash([string]$Arquivo) {
        if ((Get-FileHash -Algorithm SHA256 -LiteralPath $Arquivo).Hash -ne $sha) {
            throw 'SHA-256 nao confere. Nenhum programa foi executado.'
        }
    }
    if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT -or -not [Environment]::Is64BitOperatingSystem) {
        throw 'Este instalador requer Windows x64.'
    }
    if ($UpdateOnly) {
        throw 'O Grave DJ nao atualiza nem remove o mod antigo. Abra este instalador sem -UpdateOnly.'
    }
    if (-not $VerificarPacote) {
        Add-Type -AssemblyName System.Windows.Forms
        $opcao = [Windows.Forms.MessageBox]::Show(
            'Instalar o painel Grave DJ para VoiceMeeter Standard? O Discord e os mods existentes nao serao modificados. Use a chave e o ID ja vinculados ao OraculoX.',
            'OraculoX | Grave DJ', 'YesNo', 'Question')
        if ($opcao -ne 'Yes') { return }
        Request-License
    }
    $temp = Join-Path ([IO.Path]::GetTempPath()) ('OraculoX-GraveDJ-' + [guid]::NewGuid().ToString('N'))
    [IO.Directory]::CreateDirectory($temp) | Out-Null
    $exe = Join-Path $temp 'OraculoX-GraveDJ.exe'
    $report = Join-Path $temp 'teste.txt'
    $tls = [Net.ServicePointManager]::SecurityProtocol
    try {
        if ($PSVersionTable.PSEdition -eq 'Desktop') {
            [Net.ServicePointManager]::SecurityProtocol = $tls -bor [Net.SecurityProtocolType]::Tls12
        }
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 30
        if ($response.Content.Length -gt 100000) { throw 'Pacote maior que o esperado.' }
        [IO.File]::WriteAllBytes($exe, [Convert]::FromBase64String([string]$response.Content))
        Confirmar-Hash $exe
        if ($VerificarPacote) {
            $proc = Start-Process -FilePath $exe -ArgumentList @('--self-test', ('"' + $report + '"')) -WindowStyle Hidden -Wait -PassThru
            if ($proc.ExitCode -ne 0) { throw 'Falha na verificacao do painel.' }
            Get-Content -LiteralPath $report -Encoding UTF8
            return
        }
        $dest = Join-Path $env:LOCALAPPDATA ('OraculoX-GraveDJ\' + $sha.Substring(0,12))
        [IO.Directory]::CreateDirectory($dest) | Out-Null
        $installed = Join-Path $dest 'OraculoX-GraveDJ.exe'
        if (-not [IO.File]::Exists($installed)) { [IO.File]::Copy($exe, $installed, $false) }
        Confirmar-Hash $installed
        Set-Content -LiteralPath $installed -Stream Zone.Identifier -Encoding Ascii -Value '[ZoneTransfer]', 'ZoneId=3'
        $programas = [Environment]::GetFolderPath([Environment+SpecialFolder]::Programs)
        $shell = New-Object -ComObject WScript.Shell
        $atalho = $shell.CreateShortcut((Join-Path $programas 'OraculoX Grave DJ.lnk'))
        $atalho.TargetPath = $installed
        $atalho.WorkingDirectory = $dest
        $atalho.Description = 'Painel de grave do VoiceMeeter Standard'
        $atalho.Save()
        Write-Host 'Grave DJ instalado. Abra OraculoX Grave DJ no menu Iniciar.' -ForegroundColor Green
        if (-not $NoRestart) { Start-Process -FilePath $installed -WorkingDirectory $dest }
    } finally {
        if ($PSVersionTable.PSEdition -eq 'Desktop') { [Net.ServicePointManager]::SecurityProtocol = $tls }
        foreach ($file in @($exe, $report)) { if ([IO.File]::Exists($file)) { [IO.File]::Delete($file) } }
        if ([IO.Directory]::GetFileSystemEntries($temp).Length -eq 0) { [IO.Directory]::Delete($temp) }
    }
}
