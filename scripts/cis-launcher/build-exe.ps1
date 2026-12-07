# Script para compilar CIS-Launcher (TypeScript -> JS -> CIS-Launcher.exe)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "[1/3] Compilando TypeScript..." -ForegroundColor Cyan
npx.cmd tsc -p tsconfig.json

Write-Host "[2/3] Empaquetando bundle único (dist/bundle.cjs) en UTF-8..." -ForegroundColor Cyan
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$catalogCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "dist\catalog.js"), [System.Text.Encoding]::UTF8)
$serverCode = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot "dist\server.js"), [System.Text.Encoding]::UTF8)
$bundle = @"
const __modules = {};
(function(exports) {
$catalogCode
})(__modules['./catalog'] = {});
const __origRequire = require;
function __customRequire(name) {
  if (name === './catalog') return __modules['./catalog'];
  return __origRequire(name);
}
(function(require, exports) {
$serverCode
})(__customRequire, {});
"@
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot "dist\bundle.cjs"), $bundle, $utf8NoBom)

Write-Host "[3/3] Generando CIS-Launcher.exe..." -ForegroundColor Cyan
$seaConfig = @{
  main = "dist/bundle.cjs"
  output = "CIS-Launcher.exe"
  disableExperimentalSEAWarning = $true
} | ConvertTo-Json
Set-Content -Path "sea-config.json" -Value $seaConfig -Encoding UTF8

# Node v26+ soporta --build-sea directamente si está disponible, o bien crear lanzador .bat/.exe
try {
  node --build-sea sea-config.json
  Write-Host "SEA generado con éxito." -ForegroundColor Green
} catch {
  Write-Host "Creando lanzador directo CIS-Launcher.cmd como alternativa rápida..." -ForegroundColor Yellow
  Set-Content -Path "CIS-Launcher.cmd" -Value "@echo off`r`ncd /d `"%~dp0`"`r`nnode dist\bundle.cjs`r`npause" -Encoding ASCII
}

Write-Host "¡Listo! Puedes iniciar con: node dist/bundle.cjs" -ForegroundColor Green
