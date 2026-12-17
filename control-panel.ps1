$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
while ($true) {
 Write-Host "`nSOUQAK | LOCAL CONTROL PANEL" -ForegroundColor Cyan
 Write-Host '1 Start TEST (3002 / 3003)'
 Write-Host '2 Start normal development (3001 / 3000)'
 Write-Host '3 Run local tests and report'
 Write-Host '4 Create local demo accounts (prints temporary passwords)'
 Write-Host '5 Open test report'
 Write-Host '6 Check local health'
 Write-Host '0 Exit'
 try {
 switch (Read-Host 'Select') {
 '1' { & .\scripts\start-local.ps1 }
 '2' { if ((Read-Host 'Cloud data may be used. Type NORMAL to continue') -ceq 'NORMAL') {
 $root=$PSScriptRoot.Replace("'","''")
 $a="cd '$root\apps\api'; 'DATABASE_URL','SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','PASSWORD_RESET_URL','PORT','CORS_ORIGIN' | ForEach-Object { Remove-Item ('Env:' + `$_) -ErrorAction SilentlyContinue }; `$env:NODE_ENV='development'; `$env:PORT='3001'; npm run start:dev"
 $b="cd '$root\apps\storefront'; `$env:NEXT_PUBLIC_SOUQAK_MODE='normal'; `$env:NEXT_PUBLIC_API_URL='http://localhost:3001'; npm run dev -- --port 3000"
 foreach($cmd in @($a,$b)){Start-Process powershell -ArgumentList '-NoExit','-EncodedCommand',([Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd)))} } }
 '3' { & .\scripts\test-local.ps1 }
 '4' { Push-Location apps/api; try { node test/seed-local.mjs --seed; if($LASTEXITCODE -ne 0){throw 'Seed failed'} } finally {Pop-Location} }
 '5' { Invoke-Item .\test-reports\test-report.html }
 '6' { Invoke-RestMethod http://127.0.0.1:3002/health }
 '0' { return }
 }
 } catch { Write-Warning $_.Exception.Message }
}
