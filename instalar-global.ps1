# OraculoX PC | Windows PowerShell 5.1 ou PowerShell 7 no Windows.
# O menu do instalador permite escolher o cliente e confirmar a operacao.
[CmdletBinding()]
param(
    [string]$LicenseCode,
    [string]$DiscordId,
    [switch]$UpdateOnly,
    [switch]$NoRestart
)

& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'

    $pacoteUrl = 'https://raw.githubusercontent.com/rafaelkuhldeoliveira-max/discord-utis-mod-/main/distribuicao/windows/4.1.6/OraculoX-Windows.zip'
    $shaPacote = '4f075f73ec119176d55bad8bc1cce9016d5cf9c76b72f00417fc1ba4fb8df3a5'
    $shaInstalador = '0be1fc5023158e187c5873bd6eab59ce1068a4979c4a76e93fb58256ce32e835'
    $nomeInstalador = 'OraculoX-Installer.exe'
    $licenseApi = 'https://painel-acessos-site-monitoramento.vercel.app/api/licenses/validate'
    $licenseDir = Join-Path $env:LOCALAPPDATA 'OraculoX'
    $licenseFile = Join-Path $licenseDir 'license-device.id'
    $discordIdPattern = '^\d{17,20}$'

    function Ler-Sha256([IO.Stream]$fluxo) {
        $algoritmo = [Security.Cryptography.SHA256]::Create()
        try {
            return [BitConverter]::ToString($algoritmo.ComputeHash($fluxo)).Replace('-', '')
        } finally { $algoritmo.Dispose() }
    }


    function Aguardar-ArquivoTemporario([scriptblock]$Operacao, [string]$Etapa) {
        for ($tentativa = 0; $tentativa -lt 10; $tentativa++) {
            try { return (& $Operacao) }
            catch {
                $e = $_.Exception
                while ($null -ne $e.InnerException) { $e = $e.InnerException }
                if ($e -isnot [IO.IOException] -or (($e.HResult -band 65535) -notin @(32, 33))) { throw }
                if ($tentativa -eq 9) { throw "O arquivo temporario permaneceu em uso durante a etapa: $Etapa. $($e.Message)" }
                Start-Sleep -Milliseconds 350
            }
        }
    }

    function Limpar-ArquivoTemporario([string]$Arquivo) {
        Aguardar-ArquivoTemporario -Etapa 'limpar arquivo' -Operacao {
            [IO.File]::Delete($Arquivo)
        }
    }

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

    function Test-KeepInstalledPayload($paths, $assembly) {
        $payloadNames = @('patcher.js', 'preload.js', 'renderer.js', 'renderer.css')
        foreach ($name in $payloadNames) {
            $file = Join-Path $paths.Dist $name
            if (-not [IO.File]::Exists($file) -or (Get-Item -LiteralPath $file).Length -eq 0) { return $false }
        }
        $stream = $assembly.GetManifestResourceStream('patcher.js')
        if (-not $stream) { throw 'Pacote verificado sem o recurso patcher.js.' }
        $reader = New-Object IO.StreamReader($stream)
        try { $packaged = $reader.ReadToEnd() } finally { $reader.Dispose() }
        $installed = [IO.File]::ReadAllText((Join-Path $paths.Dist 'patcher.js'))
        $pattern = '(?m)^// Version:\s*(\d+(?:\.\d+){1,3})'
        $a = [regex]::Match($installed, $pattern)
        $b = [regex]::Match($packaged, $pattern)
        if (-not $b.Success) { throw 'Pacote verificado sem identificador de versao.' }
        if (-not $a.Success) { return $false }
        $installedVersion = [version]$a.Groups[1].Value
        $packagedVersion = [version]$b.Groups[1].Value
        # Preserve newer builds; never downgrade automatically.
        if ($installedVersion -gt $packagedVersion) { return $true }
        if ($installedVersion -lt $packagedVersion) { return $false }

        # A matching version is not proof of integrity. Verify the actual payload
        # against the already checksum-verified installer before skipping repair.
        foreach ($name in $payloadNames) {
            $resource = $assembly.GetManifestResourceStream($name)
            if (-not $resource) { throw ('Pacote verificado sem o recurso: ' + $name) }
            try { $expectedHash = Ler-Sha256 $resource } finally { $resource.Dispose() }
            $file = Join-Path $paths.Dist $name
            $actualHash = Aguardar-ArquivoTemporario -Etapa ('verificar ' + $name) -Operacao {
                $installedStream = [IO.File]::OpenRead($file)
                try { Ler-Sha256 $installedStream } finally { $installedStream.Dispose() }
            }
            if ($actualHash -ne $expectedHash) {
                Write-Host ('Arquivo da versao atual difere do pacote verificado: ' + $name + '. Reparo necessario.') -ForegroundColor Yellow
                return $false
            }
        }
        return $true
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

    if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
        throw 'Este instalador requer o Windows.'
    }

    Request-License

    $temp = Join-Path ([IO.Path]::GetTempPath()) ('OraculoX-PC-' + [guid]::NewGuid().ToString('N'))
    $zip = Join-Path $temp 'OraculoX-Windows.zip'
    $exe = Join-Path $temp $nomeInstalador
    $tlsAnterior = [Net.ServicePointManager]::SecurityProtocol
    New-Item -Path $temp -ItemType Directory | Out-Null
    try {
        if ($PSVersionTable.PSEdition -eq 'Desktop') {
            [Net.ServicePointManager]::SecurityProtocol = $tlsAnterior -bor [Net.SecurityProtocolType]::Tls12
        }
        Write-Host 'OraculoX PC: baixando o instalador para Windows...'
        Invoke-WebRequest -UseBasicParsing -Uri $pacoteUrl -OutFile $zip
        Add-Type -AssemblyName System.IO.Compression
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $arquivo = [IO.File]::OpenRead($zip)
        try {
            if ((Ler-Sha256 $arquivo) -ne $shaPacote) {
                throw 'O SHA-256 do pacote difere do publicado. Download interrompido.'
            }
            $arquivo.Position = 0
            $pacote = [IO.Compression.ZipArchive]::new($arquivo, [IO.Compression.ZipArchiveMode]::Read, $true)
            try {
                $entrada = $pacote.GetEntry($nomeInstalador)
                if ($null -eq $entrada) { throw 'O pacote veio sem o instalador do OraculoX PC.' }
                [IO.Compression.ZipFileExtensions]::ExtractToFile($entrada, $exe)
            } finally { $pacote.Dispose() }
        } finally { $arquivo.Dispose() }
        Aguardar-ArquivoTemporario -Etapa 'marcar arquivo baixado da internet' -Operacao {
            Set-Content -LiteralPath $exe -Stream Zone.Identifier -Encoding Ascii -Value '[ZoneTransfer]', 'ZoneId=3'
        }
        $hashVerificado = Aguardar-ArquivoTemporario -Etapa 'verificar SHA-256 do executavel' -Operacao {
            $binario = [IO.File]::OpenRead($exe)
            try { Ler-Sha256 $binario } finally { $binario.Dispose() }
        }
        if ($hashVerificado -ne $shaInstalador) {
            throw 'O SHA-256 do executavel difere do publicado. Abertura cancelada.'
        }
        if ($UpdateOnly) {
            if ($PSVersionTable.PSEdition -eq 'Core') { throw 'A atualizacao automatica deve executar no Windows PowerShell 5.1.' }
            Add-Type -AssemblyName System.Windows.Forms
            Add-Type -AssemblyName PresentationFramework
            $installerAssembly = [Reflection.Assembly]::Load([IO.File]::ReadAllBytes($exe))
            $paths = [EndcordInstaller.Core.InstallerPaths]::FromEnvironment()
            $targets = New-Object 'System.Collections.Generic.List[EndcordInstaller.Core.DiscordInstall]'
            foreach ($target in [EndcordInstaller.Core.DiscordLocator]::FindAll($paths)) {
                if ($target.HasEndcord) { $targets.Add($target) }
            }
            if ($targets.Count -eq 0) { throw 'Nenhuma instalacao ativa do mod principal foi encontrada. Use o instalador normal uma vez.' }
            $guard = New-Object System.Threading.Mutex($false, 'Local\EndcordInstaller')
            $locked = $false
            try {
                try { $locked = $guard.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $locked = $true }
                if (-not $locked) { throw 'Outro instalador esta em execucao. Feche-o antes de atualizar.' }
                if (Test-KeepInstalledPayload $paths $installerAssembly) {
                    Write-Host 'Mod principal ja esta na versao publicada ou mais recente. Preservando sua build e configuracoes.' -ForegroundColor Green
                    return
                }
                $progress = [System.Action[EndcordInstaller.Core.InstallProgressEvent]] {
                    param($event)
                    if ($event.LogMessage) { Write-Host ('  ' + $event.LogMessage) }
                }
                Write-Host 'Atualizando o mod principal ja instalado...'
                $result = [EndcordInstaller.Core.InstallationEngine]::RunInstall(
                    $paths, $targets, $false, (-not $NoRestart), $progress, [Threading.CancellationToken]::None)
                if (-not $result.Success) { throw ('Falha ao atualizar o mod principal: ' + $result.FailureKind + ' ' + $result.ErrorDetail) }
                Write-Host 'Mod principal atualizado.' -ForegroundColor Green
            } finally {
                if ($locked) { $guard.ReleaseMutex() }
                $guard.Dispose()
            }
        } else {
            Write-Host 'OraculoX PC: SHA-256 conferido. Abrindo o menu do instalador...'
            $processo = Start-Process -FilePath $exe -WorkingDirectory $temp -PassThru -Wait
            if ($processo.ExitCode -ne 0) { throw "O instalador encerrou com o codigo $($processo.ExitCode)." }
        }
    } finally {
        if ($PSVersionTable.PSEdition -eq 'Desktop') { [Net.ServicePointManager]::SecurityProtocol = $tlsAnterior }
        foreach ($item in @($exe, $zip)) {
            try { Limpar-ArquivoTemporario $item }
            catch { try { Write-Warning -WarningAction Continue ('Nao foi possivel limpar o arquivo temporario: ' + $item) } catch {} }
        }
        try {
            if ([IO.Directory]::Exists($temp) -and [IO.Directory]::GetFileSystemEntries($temp).Length -eq 0) {
                [IO.Directory]::Delete($temp, $false)
            }
        } catch { try { Write-Warning -WarningAction Continue ('Nao foi possivel limpar a pasta temporaria: ' + $temp) } catch {} }
    }
}
