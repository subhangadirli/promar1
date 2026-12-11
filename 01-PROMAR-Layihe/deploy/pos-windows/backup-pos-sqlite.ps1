<#
.SYNOPSIS
    Triggers a WAL-safe online SQLite backup via the local PROMAR POS service
    (POST http://127.0.0.1:<port>/api/backup), verifies the SHA-256 digest on disk,
    and optionally copies the verified backup to a secondary directory/drive.
#>
[CmdletBinding()]
param(
    [string]$ServiceConfigPath = "C:\ProgramData\PROMAR\POS\pos-service.json",
    [string]$CopyToDirectory = ""
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

if (-not (Test-Path $ServiceConfigPath)) {
    throw "POS service config not found: $ServiceConfigPath"
}

$cfg = Get-Content -Path $ServiceConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
$port = if ($null -ne $cfg.Pos.Port -and [int]$cfg.Pos.Port -gt 0) { [int]$cfg.Pos.Port } else { 5179 }
$localKey = [string]$cfg.Pos.LocalKey

$headers = @{}
if (-not [string]::IsNullOrWhiteSpace($localKey)) {
    $headers["X-Promar-Key"] = $localKey
}

$backupUrl = "http://127.0.0.1:$port/api/backup"
$result = Invoke-RestMethod -Uri $backupUrl -Method Post -Headers $headers -TimeoutSec 60

if (-not (Test-Path $result.fullPath)) {
    throw "Backup API succeeded but file was not found on disk: $($result.fullPath)"
}

$actualHash = (Get-FileHash -Path $result.fullPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $result.sha256.ToLowerInvariant()) {
    throw "Backup SHA-256 mismatch! Expected $($result.sha256), got $actualHash."
}

if (-not [string]::IsNullOrWhiteSpace($CopyToDirectory)) {
    New-Item -ItemType Directory -Path $CopyToDirectory -Force | Out-Null
    Copy-Item -Path $result.fullPath -Destination (Join-Path $CopyToDirectory $result.fileName) -Force
    $sidecar = "$($result.fullPath).sha256"
    if (Test-Path $sidecar) {
        Copy-Item -Path $sidecar -Destination (Join-Path $CopyToDirectory "$($result.fileName).sha256") -Force
    }
}

Write-Host "BACKUP_OK: $($result.fileName) ($($result.sizeBytes) bytes, sha256=$($result.sha256), pruned=$($result.prunedCount))"
