# Build, start, migrate, seed, and smoke-test TZW LTD Docker stack (compose project: tzw)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "Created .env from .env.example"
    } else {
        Write-Warning ".env missing — using compose defaults"
    }
}

Write-Host "`n=== docker compose build ==="
docker compose build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== docker compose up -d ==="
docker compose up -d
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== Waiting for Postgres (30s) ==="
Start-Sleep -Seconds 30

Write-Host "`n=== npm run migrate:all ==="
npm run migrate:all
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== npm run seed:all ==="
npm run seed:all
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== Smoke tests ==="
$checks = @(
    @{ Name = "API Gateway"; Url = "http://localhost:5000/health" },
    @{ Name = "Auth service"; Url = "http://localhost:5001/health" },
    @{ Name = "Nginx (frontend+api)"; Url = "http://localhost:80/" },
    @{ Name = "Frontend direct"; Url = "http://localhost:3000/" }
)

foreach ($c in $checks) {
    try {
        $r = Invoke-WebRequest -Uri $c.Url -UseBasicParsing -TimeoutSec 15
        Write-Host ("[OK] {0} -> {1}" -f $c.Name, $r.StatusCode)
    } catch {
        Write-Host ("[FAIL] {0} -> {1}" -f $c.Name, $_.Exception.Message)
    }
}

Write-Host "`n=== API route smoke (login + refresh-token) ==="
& (Join-Path $PSScriptRoot "test-api-routes.ps1")

Write-Host "`nDone. Open http://localhost/login (nginx) or http://localhost:3000 (frontend container)"
