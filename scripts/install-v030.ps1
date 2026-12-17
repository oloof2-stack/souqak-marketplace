$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$old = Join-Path $HOME 'Projects\souqak-v0.2.0'
$api = Join-Path $root 'apps\api'
$web = Join-Path $root 'apps\storefront'
if (!(Test-Path (Join-Path $api '.env'))) {
    if (!(Test-Path (Join-Path $old 'apps\api\.env'))) { throw 'Missing existing API .env; configure it locally first.' }
    Copy-Item (Join-Path $old 'apps\api\.env') (Join-Path $api '.env')
}
if (!(Test-Path (Join-Path $web '.env.local'))) {
    if (Test-Path (Join-Path $old 'apps\storefront\.env.local')) { Copy-Item (Join-Path $old 'apps\storefront\.env.local') (Join-Path $web '.env.local') }
    else { throw 'Missing storefront .env.local in v0.2.0; configure locally.' }
}
function Run-Npm { param([string[]]$Arguments) & npm.cmd @Arguments; if ($LASTEXITCODE -ne 0) { throw "npm failed: $Arguments" } }
Push-Location $api
try { Run-Npm -Arguments @('ci'); Run-Npm -Arguments @('run','build') } finally { Pop-Location }
Push-Location $web
try { Run-Npm -Arguments @('ci'); Run-Npm -Arguments @('run','lint'); Run-Npm -Arguments @('run','build') } finally { Pop-Location }
$env:NODE_PATH = Join-Path $api 'node_modules'
& node (Join-Path $root 'scripts\check-source.cjs'); if ($LASTEXITCODE -ne 0) { throw 'Source tests failed' }
& node (Join-Path $root 'scripts\check-v020.cjs'); if ($LASTEXITCODE -ne 0) { throw 'Image tests failed' }
Write-Host 'SOUQAK BUILD AND OFFLINE TESTS PASSED' -ForegroundColor Green
Write-Host 'Before starting: review INSTALL-v0.3.0.md and test migration 007 on staging.'
