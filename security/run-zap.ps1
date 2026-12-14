param(
  [string]$TargetUrl = "http://host.docker.internal:3000",
  [ValidateSet("baseline", "api", "both")]
  [string]$Mode = "both"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path "$PSScriptRoot\..").Path
$ReportDir = Join-Path $RepoRoot "security-reports"
New-Item -ItemType Directory -Force -Path $ReportDir | Out-Null

Write-Host "=== OWASP ZAP Security Audit - BT Restaurant ===" -ForegroundColor Cyan
Write-Host "Target: $TargetUrl"
Write-Host "Mode:   $Mode"

# Verificar que Docker daemon esté en ejecución
docker info | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Error "Docker Desktop no está iniciado. Ábrelo y vuelve a ejecutar este script."
  exit 1
}

if ($Mode -eq "baseline" -or $Mode -eq "both") {
  Write-Host "`n[1/2] Ejecutando OWASP ZAP Baseline Scan..." -ForegroundColor Yellow
  docker run --rm `
    -v "${ReportDir}:/zap/wrk:rw" `
    -v "${RepoRoot}\security:/zap/config:ro" `
    ghcr.io/zaproxy/zaproxy:stable `
    zap-baseline.py `
    -t "$TargetUrl" `
    -c /zap/config/zap-rules.tsv `
    -r zap-baseline-report.html `
    -w zap-baseline-report.md `
    -J zap-baseline-report.json `
    -I
  Write-Host "Reporte Baseline generado en: $ReportDir\zap-baseline-report.html" -ForegroundColor Green
}

if ($Mode -eq "api" -or $Mode -eq "both") {
  Write-Host "`n[2/2] Ejecutando OWASP ZAP OpenAPI Scan..." -ForegroundColor Yellow
  docker run --rm `
    -v "${ReportDir}:/zap/wrk:rw" `
    -v "${RepoRoot}\security:/zap/config:ro" `
    ghcr.io/zaproxy/zaproxy:stable `
    zap-api-scan.py `
    -t /zap/config/openapi.json `
    -f openapi `
    -O "$TargetUrl" `
    -c /zap/config/zap-rules.tsv `
    -r zap-api-report.html `
    -w zap-api-report.md `
    -J zap-api-report.json `
    -I
  Write-Host "Reporte API Scan generado en: $ReportDir\zap-api-report.html" -ForegroundColor Green
}

Write-Host "`nAuditoria OWASP ZAP finalizada. Revisa la carpeta security-reports/" -ForegroundColor Cyan
