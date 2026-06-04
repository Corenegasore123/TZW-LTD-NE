# TZW LTD - Restore PostgreSQL databases from a backup folder
#
# Usage:
#   .\scripts\restore-databases.ps1 -BackupDir "backups\tzw-backup-20250603-120000"
#   .\scripts\restore-databases.ps1 -BackupDir "backups\tzw-backup-20250603-120000" -Only auth_db
#
# WARNING: Overwrites existing data in the target database(s).

param(
    [Parameter(Mandatory = $true)]
    [string]$BackupDir,

    [string]$Only = ""
)

$ErrorActionPreference = "Stop"

$BackupDir = Resolve-Path $BackupDir

$databases = @(
    @{ Container = "tzw_postgres_auth"; Db = "auth_db"; File = "auth_db.sql" },
    @{ Container = "tzw_postgres_user"; Db = "user_db"; File = "user_db.sql" },
    @{ Container = "tzw_postgres_extinguisher"; Db = "extinguisher_db"; File = "extinguisher_db.sql" },
    @{ Container = "tzw_postgres_inspection"; Db = "inspection_db"; File = "inspection_db.sql" },
    @{ Container = "tzw_postgres_notification"; Db = "notification_db"; File = "notification_db.sql" }
)

if ($Only) {
    $databases = $databases | Where-Object { $_.Db -eq $Only }
    if (-not $databases) {
        throw "Unknown database '$Only'. Use: auth_db, user_db, extinguisher_db, inspection_db, notification_db"
    }
}

Write-Host ""
Write-Host "TZW database restore" -ForegroundColor Cyan
Write-Host "From: $BackupDir"
Write-Host ""
Write-Host "This will REPLACE data in the selected database(s)." -ForegroundColor Yellow
$confirm = Read-Host "Type YES to continue"
if ($confirm -ne "YES") {
    Write-Host "Cancelled."
    exit 0
}

foreach ($db in $databases) {
    $path = Join-Path $BackupDir $db.File
    if (-not (Test-Path $path)) {
        throw "Missing backup file: $path"
    }

    $running = docker inspect -f "{{.State.Running}}" $db.Container 2>$null
    if ($running -ne "true") {
        throw "Container '$($db.Container)' is not running. Start stack: npm run docker:up"
    }

    $tmpInContainer = "/tmp/tzw-restore-$($db.Db).sql"
    Write-Host "  Restoring $($db.Db) from $($db.File)..."

    docker cp $path ('{0}:{1}' -f $db.Container, $tmpInContainer)
    if ($LASTEXITCODE -ne 0) { throw "docker cp failed for $($db.Db)" }

    docker exec $db.Container psql -U postgres -d $db.Db -v ON_ERROR_STOP=1 -f $tmpInContainer
    if ($LASTEXITCODE -ne 0) { throw "psql restore failed for $($db.Db)" }

    docker exec $db.Container rm -f $tmpInContainer | Out-Null
}

Write-Host ""
Write-Host "Restore complete." -ForegroundColor Green
Write-Host ""
