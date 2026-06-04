# Smoke-test gateway API paths (expects tzw stack running on localhost)
$ErrorActionPreference = "Stop"
$base = "http://localhost"

function Test-Route($Name, $Method, $Path, $Body, $AllowedStatus) {
    $uri = if ($Path -match '^https?://') { $Path } else { "$base$Path" }
    try {
        $params = @{
            Uri             = $uri
            Method          = $Method
            UseBasicParsing = $true
            TimeoutSec      = 15
        }
        if ($Body) {
            $params.Body = $Body
            $params.ContentType = "application/json"
        }
        $r = Invoke-WebRequest @params
        $code = [int]$r.StatusCode
    } catch {
        $code = [int]$_.Exception.Response.StatusCode
        if (-not $code) {
            Write-Host "[FAIL] $Name -> $($_.Exception.Message)"
            return $false
        }
    }
    if ($AllowedStatus -contains $code) {
        Write-Host "[OK] $Name -> $code"
        return $true
    }
    Write-Host "[FAIL] $Name -> $code (expected $($AllowedStatus -join '|'))"
    return $false
}

Write-Host "=== API route checks via nginx ($base) ==="
$loginBody = '{"email":"corenegasore@gmail.com","password":"wrong"}'
$ok = $true
$ok = (Test-Route "POST /api/auth/login" POST "/api/auth/login" $loginBody @(401, 400, 200)) -and $ok
$ok = (Test-Route "POST /api/auth/refresh-token" POST "/api/auth/refresh-token" "{}" @(401, 400, 200)) -and $ok
$ok = (Test-Route "GET /health (gateway :5000)" GET "http://localhost:5000/health" $null @(200)) -and $ok

if (-not $ok) { exit 1 }
Write-Host "`nRoutes reachable (404 means rebuild api-gateway: npm run docker:rebuild)"
