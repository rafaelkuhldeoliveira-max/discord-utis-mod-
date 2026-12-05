# OraculoX PC | Windows PowerShell 5.1 ou PowerShell 7 no Windows.
# O menu do instalador permite escolher o cliente e confirmar a operacao.
[CmdletBinding()]
param()

& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'

    $pacoteUrl = 'https://raw.githubusercontent.com/rafaelkuhldeoliveira-max/discord-utis-mod-/1189d1379e9bbaf64e8495d9434ac6aa3df9c48c/distribuicao/windows/OraculoX-Windows.zip'
    $shaPacote = 'f149ba8d6f4248c5ab78a751257cc6efe4ee9a11404a64c2fcb2a825a278674c'
    $shaInstalador = '72aefdf6cce7bb2754b6525c3514dc7c7671e902c75502807023abdcd5ccabe7'
    $nomeInstalador = 'OraculoX-Installer.exe'

    $licenseApi = 'https://painel-acessos-site-monitoramento.vercel.app/api/licenses/validate'
    $licenseDir = Join-Path $env:LOCALAPPDATA 'OraculoX'
    $licenseFile = Join-Path $licenseDir 'license-device.id'
    $licensePattern = '^(?=(?:\D*\d){4}\D*$)(?=(?:[^a-z]*[a-z]){4}[^a-z]*$)[a-z0-9]{8}
        $algoritmo = [Security.Cryptography.SHA256]::Create()
        try {
            return [BitConverter]::ToString($algoritmo.ComputeHash($fluxo)).Replace('-', '')
        } finally { $algoritmo.Dispose() }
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

        # Preserve a origem da Internet ao extrair o executavel.
        Set-Content -LiteralPath $exe -Stream Zone.Identifier -Encoding Ascii -Value '[ZoneTransfer]', 'ZoneId=3'
        $binario = [IO.File]::OpenRead($exe)
        try {
            if ((Ler-Sha256 $binario) -ne $shaInstalador) {
                throw 'O SHA-256 do executavel difere do publicado. Abertura cancelada.'
            }
            Write-Host 'OraculoX PC: SHA-256 conferido. Abrindo o menu do instalador...'
            $processo = Start-Process -FilePath $exe -WorkingDirectory $temp -PassThru -Wait
            if ($processo.ExitCode -ne 0) { throw "O instalador encerrou com o codigo $($processo.ExitCode)." }
        } finally { $binario.Dispose() }
    } finally {
        if ($PSVersionTable.PSEdition -eq 'Desktop') { [Net.ServicePointManager]::SecurityProtocol = $tlsAnterior }
        foreach ($item in @($exe, $zip)) {
            if ([IO.File]::Exists($item)) { [IO.File]::Delete($item) }
        }
        if ([IO.Directory]::GetFileSystemEntries($temp).Length -eq 0) { [IO.Directory]::Delete($temp) }
    }
}


    function Get-LicenseDeviceId {
        if (Test-Path -LiteralPath $licenseFile) {
            $saved = (Get-Content -LiteralPath $licenseFile -Raw -ErrorAction SilentlyContinue).Trim()
            if ($saved -match '^[0-9a-fA-F-]{36}
        $algoritmo = [Security.Cryptography.SHA256]::Create()
        try {
            return [BitConverter]::ToString($algoritmo.ComputeHash($fluxo)).Replace('-', '')
        } finally { $algoritmo.Dispose() }
    }

    if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
        throw 'Este instalador requer o Windows.'
    }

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

        # Preserve a origem da Internet ao extrair o executavel.
        Set-Content -LiteralPath $exe -Stream Zone.Identifier -Encoding Ascii -Value '[ZoneTransfer]', 'ZoneId=3'
        $binario = [IO.File]::OpenRead($exe)
        try {
            if ((Ler-Sha256 $binario) -ne $shaInstalador) {
                throw 'O SHA-256 do executavel difere do publicado. Abertura cancelada.'
            }
            Write-Host 'OraculoX PC: SHA-256 conferido. Abrindo o menu do instalador...'
            $processo = Start-Process -FilePath $exe -WorkingDirectory $temp -PassThru -Wait
            if ($processo.ExitCode -ne 0) { throw "O instalador encerrou com o codigo $($processo.ExitCode)." }
        } finally { $binario.Dispose() }
    } finally {
        if ($PSVersionTable.PSEdition -eq 'Desktop') { [Net.ServicePointManager]::SecurityProtocol = $tlsAnterior }
        foreach ($item in @($exe, $zip)) {
            if ([IO.File]::Exists($item)) { [IO.File]::Delete($item) }
        }
        if ([IO.Directory]::GetFileSystemEntries($temp).Length -eq 0) { [IO.Directory]::Delete($temp) }
    }
}
) { return $saved.ToLowerInvariant() }
        }
        New-Item -ItemType Directory -Force -Path $licenseDir | Out-Null
        $id = [guid]::NewGuid().ToString('D')
        Set-Content -LiteralPath $licenseFile -Value $id -Encoding ASCII -Force
        return $id
    }

    function Request-License {
        $code = (Read-Host 'Digite a chave de acesso (4 letras e 4 numeros)').Trim().ToLowerInvariant()
        if ($code -notmatch $licensePattern) {
            throw 'Chave invalida: use exatamente 4 letras e 4 numeros.'
        }
        $payload = @{ code = $code; deviceId = (Get-LicenseDeviceId) } | ConvertTo-Json -Compress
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
    function Ler-Sha256([IO.Stream]$fluxo) {
        $algoritmo = [Security.Cryptography.SHA256]::Create()
        try {
            return [BitConverter]::ToString($algoritmo.ComputeHash($fluxo)).Replace('-', '')
        } finally { $algoritmo.Dispose() }
    }

    if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
        throw 'Este instalador requer o Windows.'
    }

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

        # Preserve a origem da Internet ao extrair o executavel.
        Set-Content -LiteralPath $exe -Stream Zone.Identifier -Encoding Ascii -Value '[ZoneTransfer]', 'ZoneId=3'
        $binario = [IO.File]::OpenRead($exe)
        try {
            if ((Ler-Sha256 $binario) -ne $shaInstalador) {
                throw 'O SHA-256 do executavel difere do publicado. Abertura cancelada.'
            }
            Write-Host 'OraculoX PC: SHA-256 conferido. Abrindo o menu do instalador...'
            $processo = Start-Process -FilePath $exe -WorkingDirectory $temp -PassThru -Wait
            if ($processo.ExitCode -ne 0) { throw "O instalador encerrou com o codigo $($processo.ExitCode)." }
        } finally { $binario.Dispose() }
    } finally {
        if ($PSVersionTable.PSEdition -eq 'Desktop') { [Net.ServicePointManager]::SecurityProtocol = $tlsAnterior }
        foreach ($item in @($exe, $zip)) {
            if ([IO.File]::Exists($item)) { [IO.File]::Delete($item) }
        }
        if ([IO.Directory]::GetFileSystemEntries($temp).Length -eq 0) { [IO.Directory]::Delete($temp) }
    }
}
