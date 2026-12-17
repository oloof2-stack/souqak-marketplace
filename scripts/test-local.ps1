$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location "$root\apps\api"
try {
    node --input-type=module -e "import {verifyApi} from './test/local-runtime.mjs'; await verifyApi();"
    if ($LASTEXITCODE -ne 0) { throw 'Start the updated local API first' }
    $dir = Join-Path $root 'test-reports'
    New-Item -ItemType Directory -Force $dir | Out-Null
    node --test --test-reporter=tap --test-reporter-destination="$dir/results.tap" --test-reporter=spec --test-reporter-destination=stdout test/api-native.test.mjs test/database-native.test.mjs test/finance-native.test.mjs
    $code = $LASTEXITCODE
    $raw = [System.Net.WebUtility]::HtmlEncode((Get-Content "$dir/results.tap" -Raw))
    $status = if ($code -eq 0) { 'PASS' } else { 'FAIL' }
    $html = "<!doctype html><meta charset=utf-8><title>SOUQAK TEST</title><h1>SOUQAK TEST - $status</h1><p>$(Get-Date -Format o)</p><pre>$raw</pre>"
    [IO.File]::WriteAllText("$dir/test-report.html",$html)
    if ($code -ne 0) { throw 'Tests failed; see test-reports' }
} finally { Pop-Location }
