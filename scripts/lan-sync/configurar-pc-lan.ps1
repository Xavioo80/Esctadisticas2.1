<#
.SYNOPSIS
  Configura una PC (PC-1 o PC-2) para Sincronización LAN Bidireccional sin Internet
  en Estadísticas 2.0 (XAMPP MySQL + Firewall Windows + lan-sync.config.json).

.EXAMPLE
  # En PC 1 (Ejecutar PowerShell como Administrador):
  .\configurar-pc-lan.ps1 -NodeId PC-1 -LocalIp 192.168.0.241 -PeerIp 192.168.0.242 -Secret "CIS-2026-CLAVE-SEGURA"

  # En PC 2 (Ejecutar PowerShell como Administrador):
  .\configurar-pc-lan.ps1 -NodeId PC-2 -LocalIp 192.168.0.242 -PeerIp 192.168.0.241 -Secret "CIS-2026-CLAVE-SEGURA"
#>

param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("PC-1", "PC-2")]
    [string]$NodeId,

    [Parameter(Mandatory = $true)]
    [string]$LocalIp,

    [Parameter(Mandatory = $true)]
    [string]$PeerIp,

    [string]$Secret = "CIS-LAN-SYNC-2026",
    [int]$Port = 3000,
    [string]$MyIniPath = "C:\xampp\mysql\bin\my.ini"
)

$ErrorActionPreference = "Stop"
$offset = if ($NodeId -eq "PC-1") { 1 } else { 2 }
$serverId = $offset
$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")

Write-Host "=== Configurando $NodeId ($LocalIp <-> $PeerIp) ===" -ForegroundColor Cyan

# 1. Configurar MySQL my.ini para IDs impares (PC-1) o pares (PC-2)
if (Test-Path $MyIniPath) {
    $backupPath = "$MyIniPath.bak_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
    Copy-Item $MyIniPath $backupPath -Force
    Write-Host "[OK] Respaldo de my.ini creado en: $backupPath" -ForegroundColor Green

    $content = Get-Content $MyIniPath -Raw
    # Eliminar configuraciones previas del bloque CIS-LAN-SYNC si existen
    $content = [regex]::Replace($content, "(?s)# BEGIN CIS-LAN-SYNC.*?# END CIS-LAN-SYNC\r?\n?", "")

    $block = @"
# BEGIN CIS-LAN-SYNC
server-id = $serverId
auto_increment_increment = 2
auto_increment_offset = $offset
# END CIS-LAN-SYNC
"@

    if ($content -match "\[mysqld\]") {
        $content = $content -replace "\[mysqld\]", "[mysqld]`r`n$block"
        Set-Content -Path $MyIniPath -Value $content -Encoding UTF8
        Write-Host "[OK] my.ini actualizado: auto_increment_increment=2, auto_increment_offset=$offset" -ForegroundColor Green
    } else {
        Write-Warning "No se encontró la sección [mysqld] en $MyIniPath. Agrégala manualmente."
    }
} else {
    Write-Warning "No se encontró $MyIniPath. Verifica la ruta de XAMPP."
}

# 2. Abrir puerto TCP en el Firewall de Windows (solo Red Privada / Local)
try {
    netsh advfirewall firewall delete rule name="Estadisticas 2.0 LAN ($Port)" 2>$null | Out-Null
    netsh advfirewall firewall add rule name="Estadisticas 2.0 LAN ($Port)" dir=in action=allow protocol=TCP localport=$Port profile=private,domain | Out-Null
    Write-Host "[OK] Firewall de Windows abierto para TCP $Port (red local)." -ForegroundColor Green
} catch {
    Write-Warning "No se pudo crear la regla de Firewall. Ejecuta PowerShell como Administrador."
}

# 3. Guardar archivo aparte lan-sync.config.json en la raíz del proyecto
$cfgObj = [ordered]@{
    nodeId              = $NodeId
    nodeName            = if ($NodeId -eq "PC-1") { "PC Principal" } else { "PC Secundaria" }
    autoIncrementOffset = $offset
    localIp             = $LocalIp
    peerUrl             = "http://${PeerIp}:${Port}"
    secret              = $Secret
    autoSyncEnabled     = $true
    autoSyncMinutes     = 5
    lastSyncAt          = $null
}

$cfgPath = Join-Path $projectRoot "lan-sync.config.json"
$cfgObj | ConvertTo-Json -Depth 4 | Set-Content -Path $cfgPath -Encoding UTF8
Write-Host "[OK] Archivo de configuración guardado en: $cfgPath" -ForegroundColor Green

Write-Host ""
Write-Host "SIGUIENTE PASO:" -ForegroundColor Yellow
Write-Host "  1. Reinicia MySQL en XAMPP (o desde CIS-Launcher.exe) para activar los IDs pares/impares."
Write-Host "  2. Inicia Estadisticas 2.0 y abre http://localhost:$Port/sincronizacion-lan"
Write-Host "  3. Pulsa 'Sincronizar Ahora' cuando la otra PC esté encendida en el router."
