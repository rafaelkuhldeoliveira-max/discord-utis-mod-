# OraculoX Windows: aviso temporario para o instalador principal.
# Nenhum programa, driver ou plugin e baixado ou instalado por este arquivo.
[CmdletBinding()]
param(
    [string]$LicenseCode,
    [string]$DiscordId,
    [switch]$UpdateOnly,
    [switch]$NoRestart,
    [switch]$VerificarPacote
)

throw 'A reinstalacao do OraculoX / Endcord esta temporariamente indisponivel. Nenhum programa foi instalado ou removido. O Grave DJ tem instalador separado na branch oraculox-grave-dj-windows.'
