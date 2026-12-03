# OraculoX PC | Windows PowerShell 5.1 ou PowerShell 7 no Windows.
# O menu do instalador permite escolher o cliente e confirmar a operacao.
[CmdletBinding()]
param()

& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'

    $pacoteUrl = 'https://raw.githubusercontent.com/rafaelkuhldeoliveira-max/discord-utis-mod-/6d3765565b0ca32dea3deecf603c28bc81f033c1/distribuicao/windows/OraculoX-Windows.zip'
    $shaPacote = 'b305bdf81fed991e4a5760868a33026db1ce62da92c40915134bb590ba3a0f5e'
    $shaInstalador = '839c95eccb382fde0ccc7468f7bd893ee2d78e60509ad6390727abd52d415f48'
    $nomeInstalador = 'OraculoX-Installer.exe'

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
