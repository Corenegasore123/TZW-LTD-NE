# Stop the tzw compose project and remove any leftover tzw_* containers.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)

Write-Host "=== docker compose down (project: tzw) ==="
docker compose down --remove-orphans @args

Write-Host "=== Removing leftover tzw_* containers ==="
$ids = docker ps -aq --filter "name=tzw_"
if ($ids) {
    docker rm -f $ids
} else {
    Write-Host "(none)"
}

Write-Host "Done. Start with: docker compose up -d --build"
