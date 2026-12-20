$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $root
$dataDir = Join-Path $root "data"
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

$port = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if (-not $port) {
  Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $root -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $dataDir "server.log") `
    -RedirectStandardError (Join-Path $dataDir "server.err.log")
}

$cf = Join-Path $env:LOCALAPPDATA "cloudflared\cloudflared.exe"
$cfg = Join-Path $env:USERPROFILE ".cloudflared\config.yml"
$running = Get-CimInstance Win32_Process -Filter "Name='cloudflared.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match "buku-kerja-guru" }
if ($cf -and (Test-Path -LiteralPath $cf) -and (Test-Path -LiteralPath $cfg) -and -not $running) {
  Start-Process -FilePath $cf -ArgumentList "tunnel", "--config", $cfg, "run", "buku-kerja-guru" -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $dataDir "tunnel.log") `
    -RedirectStandardError (Join-Path $dataDir "tunnel.err.log")
}

$backupScript = Join-Path $root "backup-db.mjs"
if ((Get-Command node -ErrorAction SilentlyContinue) -and (Test-Path -LiteralPath $backupScript)) {
  Start-Process -FilePath "node" -ArgumentList "backup-db.mjs" -WorkingDirectory $root -WindowStyle Hidden
}
