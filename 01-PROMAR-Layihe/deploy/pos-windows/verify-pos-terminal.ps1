<#
.SYNOPSIS
    Verifies PROMAR Windows POS terminal health, loopback-only network posture,
    firewall rule, local key enforcement, ACL isolation, SQLite backup integrity,
    and Microsoft Edge WebView2 Runtime availability.
#>
[CmdletBinding()]
param(
    [string]$ServiceConfigPath = "C:\ProgramData\PROMAR\POS\pos-service.json"
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$ServiceName = "PROMAR POS"
$Failures = New-Object System.Collections.Generic.List[string]

function Add-Check([bool]$Passed, [string]$Label, [string]$Detail = "") {
    if ($Passed) {
        Write-Host "[PASS] $Label" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] $Label$(if ($Detail) { " — $Detail" })" -ForegroundColor Red
        $Failures.Add("$Label ($Detail)")
    }
}

if (-not (Test-Path $ServiceConfigPath)) {
    throw "Config file not found: $ServiceConfigPath"
}
$cfg = Get-Content -Path $ServiceConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
$port = if ($null -ne $cfg.Pos.Port -and [int]$cfg.Pos.Port -gt 0) { [int]$cfg.Pos.Port } else { 5179 }
$localKey = [string]$cfg.Pos.LocalKey
$backupDir = if (-not [string]::IsNullOrWhiteSpace($cfg.Pos.BackupDirectory)) {
    [string]$cfg.Pos.BackupDirectory
} else {
    Join-Path (Split-Path -Parent $ServiceConfigPath) "backups"
}

# 1. Windows Service running
$svc = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
Add-Check ($null -ne $svc -and $svc.Status -eq "Running") "Windows Service '$ServiceName' running" "Status=$(if ($svc) { $svc.Status } else { 'Missing' })"

# 2. Loopback-only TCP listener
$listeners = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
$onlyLoopback = ($listeners.Count -gt 0) -and (($listeners | Where-Object { $_.LocalAddress -notin @("127.0.0.1", "::1") }).Count -eq 0)
Add-Check $onlyLoopback "Port $port bound strictly to loopback (127.0.0.1)" "Addresses=$((($listeners | Select-Object -ExpandProperty LocalAddress) -join ', '))"

# 3. Firewall inbound block rule
$fwRule = Get-NetFirewallRule -DisplayName "PROMAR POS Service - Block External Port $port" -ErrorAction SilentlyContinue
Add-Check ($null -ne $fwRule -and $fwRule.Enabled -eq "True" -and $fwRule.Action -eq "Block") "Windows Firewall inbound block rule active on port $port"

# 4. Health endpoint
$healthOk = $false
try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/health" -Method Get -TimeoutSec 5
    $healthOk = ($health.status -eq "ready" -and $health.database -eq "sqlite")
} catch {}
Add-Check $healthOk "GET /api/health returns ready/sqlite"

# 5. Local key enforcement
if (-not [string]::IsNullOrWhiteSpace($localKey)) {
    $unauthRejected = $false
    try {
        Invoke-WebRequest -Uri "http://127.0.0.1:$port/api/tables" -Method Get -UseBasicParsing -TimeoutSec 5 | Out-Null
    } catch {
        if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401) {
            $unauthRejected = $true
        }
    }
    Add-Check $unauthRejected "Unauthorized /api/tables rejected with 401"

    $authOk = $false
    try {
        $tables = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/tables" -Method Get `
            -Headers @{ "X-Promar-Key" = $localKey } -TimeoutSec 5
        $authOk = ($tables.Count -ge 1)
    } catch {}
    Add-Check $authOk "Authorized /api/tables returns configured tables"
}

# 6. ACL check: pos-service.json and SQLite database must NOT grant BUILTIN\Users access
function Test-UsersBlocked([string]$TargetPath) {
    $acl = Get-Acl -Path $TargetPath
    $usersSid = New-Object System.Security.Principal.SecurityIdentifier("S-1-5-32-545")
    foreach ($rule in $acl.Access) {
        try {
            $sid = $rule.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier])
            if ($sid -eq $usersSid -and $rule.AccessControlType -eq "Allow") {
                return $false
            }
        } catch {}
    }
    return $true
}
Add-Check (Test-UsersBlocked $ServiceConfigPath) "pos-service.json ACL blocks non-admin Users from reading CloudKey"
if (-not [string]::IsNullOrWhiteSpace($cfg.Pos.DatabasePath) -and (Test-Path $cfg.Pos.DatabasePath)) {
    Add-Check (Test-UsersBlocked $cfg.Pos.DatabasePath) "pos.sqlite3 ACL blocks non-admin Users from direct DB reads"
}

# 7. Latest SQLite backup verified on disk
$latestBackup = Get-ChildItem -Path $backupDir -Filter "pos-backup-*.sqlite3" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
$backupValid = $false
if ($null -ne $latestBackup -and (Test-Path "$($latestBackup.FullName).sha256")) {
    $expected = ((Get-Content -Path "$($latestBackup.FullName).sha256" -Raw).Trim() -split "\s+")[0].ToLowerInvariant()
    $actual = (Get-FileHash -Path $latestBackup.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    $backupValid = ($actual -eq $expected -and $latestBackup.Length -gt 0)
}
Add-Check $backupValid "Verified SQLite backup exists with matching SHA-256"

# 8. Microsoft Edge WebView2 Runtime (informational warning if BackOffice Desktop is used)
$wv2Keys = @(
    "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
    "HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
    "HKCU:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
)
$wv2Installed = $false
foreach ($k in $wv2Keys) {
    if (Test-Path $k) {
        $pv = (Get-ItemProperty -Path $k -Name pv -ErrorAction SilentlyContinue).pv
        if (-not [string]::IsNullOrWhiteSpace($pv) -and $pv -ne "0.0.0.0") {
            $wv2Installed = $true
            break
        }
    }
}
if ($wv2Installed) {
    Write-Host "[PASS] Microsoft Edge WebView2 Runtime installed" -ForegroundColor Green
} else {
    Write-Warning "Microsoft Edge WebView2 Runtime not detected. Install WebView2 Evergreen Runtime to launch Promar.BackOffice.Desktop."
}

# 9. Printer LAN connectivity probe (informational only; printers may be off during setup)
foreach ($printer in @(
    @{ Name = "KitchenPrinter"; Ip = [string]$cfg.Pos.KitchenPrinter.IpAddress; Port = [int]$cfg.Pos.KitchenPrinter.Port },
    @{ Name = "BillPrinter"; Ip = [string]$cfg.Pos.BillPrinter.IpAddress; Port = [int]$cfg.Pos.BillPrinter.Port }
)) {
    if (-not [string]::IsNullOrWhiteSpace($printer.Ip)) {
        $tcp = Test-NetConnection -ComputerName $printer.Ip -Port $printer.Port -WarningAction SilentlyContinue
        if ($tcp.TcpTestSucceeded) {
            Write-Host "[PASS] $($printer.Name) reachable at $($printer.Ip):$($printer.Port)" -ForegroundColor Green
        } else {
            Write-Warning "$($printer.Name) ($($printer.Ip):$($printer.Port)) is currently unreachable."
        }
    }
}

if ($Failures.Count -gt 0) {
    throw "POS terminal verification failed ($($Failures.Count) checks failed)."
}

Write-Host "ALL CHECKS PASSED: PROMAR POS terminal verified."
