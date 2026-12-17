$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (!(Test-Path "$root\apps\api\.env.test")) { throw 'Missing local .env.test' }
$api = "Set-Location -LiteralPath '$($root.Replace("'","''"))\apps\api'; node --input-type=module -e `"import {localEnv} from './test/local-runtime.mjs'; localEnv();`"; if (`$LASTEXITCODE -ne 0) { throw 'Local guard failed' }; 'DATABASE_URL','SUPABASE_URL','SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','PASSWORD_RESET_URL','PORT','CORS_ORIGIN' | ForEach-Object { Remove-Item ('Env:' + `$_) -ErrorAction SilentlyContinue }; `$env:NODE_ENV='test'; npm run build; if (`$LASTEXITCODE -ne 0) { throw 'Build failed' }; node --env-file=.env.test dist/main.js"
$web = "Set-Location -LiteralPath '$($root.Replace("'","''"))\apps\storefront'; `$env:NEXT_PUBLIC_SOUQAK_MODE='test'; `$env:NEXT_PUBLIC_API_URL='http://127.0.0.1:3002'; npm run dev -- --hostname localhost --port 3003"
foreach ($cmd in @($api,$web)) { Start-Process powershell -ArgumentList '-NoExit','-EncodedCommand',([Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd))) }
