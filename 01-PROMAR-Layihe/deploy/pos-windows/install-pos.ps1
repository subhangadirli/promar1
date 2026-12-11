<#
.SYNOPSIS
    Installs or upgrades the PROMAR Restoran Windows POS terminal stack:
      - Promar.Pos.Service as a least-privilege Windows Service (auto-restart enabled)
      - Promar.Pos.Wpf (touch POS) and Promar.BackOffice.Desktop (WebView2 Back-office)
      - Hardened config files (pos-service.json restricted to service/admins, client-config.json for UI)
      - Windows Firewall inbound block rule enforcing loopback-only port access
      - Daily Scheduled Task for WAL-safe online SQLite backups

.EXAMPLE
    .\install-pos.ps1 `
        -CloudUrl "https://pos.example.az/" `
        -CloudKey "<32+-char-Cloud__PosKey>" `
        -KitchenPrinterIp "192.168.1.50" `
        -BillPrinterIp "192.168.1.51"
#>
#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [string]$BundleRoot = "",
    [string]$InstallRoot = "C:\Program Files\PROMAR",
    [string]$DataRoot = "C:\ProgramData\PROMAR\POS",
    [string]$CloudUrl = "",
    [string]$CloudKey = "",
    [string]$BackOfficeUrl = "",
    [string]$LocalKey = "",
    [ValidateRange(1, 65535)]
    [int]$Port = 5179,
    [ValidateRange(1, 500)]
    [int]$TableCount = 20,
    [ValidateRange(5, 3600)]
    [int]$SyncEverySeconds = 30,
    [string]$KitchenPrinterIp = "",
    [ValidateRange(1, 65535)]
    [int]$KitchenPrinterPort = 9100,
    [string]$BillPrinterIp = "",
    [ValidateRange(1, 65535)]
    [int]$BillPrinterPort = 9100,
    [ValidateRange(1, 365)]
    [int]$BackupRetentionDays = 14,
    [string]$BackupTime = "04:00",
    [switch]$KeepExistingConfig,
    [switch]$SkipShortcuts
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$ServiceName = "PROMAR POS"
$ServiceDisplayName = "PROMAR Restoran POS Local Service"
$TaskName = "PROMAR POS Daily Backup"
$FirewallRuleName = "PROMAR POS Service - Block External Port $Port"

function New-RandomHexKey([int]$ByteCount = 24) {
    $bytes = New-Object byte[] $ByteCount
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    } finally {
        $rng.Dispose()
    }
    return ([System.BitConverter]::ToString($bytes) -replace "-", "").ToLowerInvariant()
}

function Write-Utf8NoBom([string]$Path, [string]$Content) {
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($Path, $Content, $utf8NoBom)
}

function Set-RestrictedAcl([string]$Path, [bool]$AllowUsersRead, [bool]$PropagateToUsers = $false) {
    # Use well-known SIDs so ACL setup works on any Windows UI language (EN/AZ/TR/RU).
    # *S-1-5-18     = SYSTEM
    # *S-1-5-32-544 = BUILTIN\Administrators
    # *S-1-5-19     = NT AUTHORITY\LOCAL SERVICE
    # *S-1-5-32-545 = BUILTIN\Users
    $isDir = Test-Path -Path $Path -PathType Container
    $inherit = if ($isDir) { "(OI)(CI)" } else { "" }
    $usersInherit = if ($isDir -and $PropagateToUsers) { "(OI)(CI)" } else { "" }

    $args = @(
        $Path,
        "/inheritance:r",
        "/grant:r", "*S-1-5-18:${inherit}F",
        "/grant:r", "*S-1-5-32-544:${inherit}F",
        "/grant:r", "*S-1-5-19:${inherit}M"
    )
    if ($AllowUsersRead) {
        $args += @("/grant:r", "*S-1-5-32-545:${usersInherit}RX")
    }
    & icacls @args | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "icacls failed for '$Path' (exit code $LASTEXITCODE)."
    }
}

function New-DesktopShortcut([string]$ShortcutPath, [string]$TargetPath, [string]$WorkingDir, [string]$Description) {
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($ShortcutPath)
    $shortcut.TargetPath = $TargetPath
    $shortcut.WorkingDirectory = $WorkingDir
    $shortcut.Description = $Description
    $shortcut.Save()
}

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if ([string]::IsNullOrWhiteSpace($BundleRoot)) {
    $ParentDir = Split-Path -Parent $ScriptDir
    if ((Test-Path (Join-Path $ParentDir "service\Promar.Pos.Service.exe")) -and
        (Test-Path (Join-Path $ParentDir "pos-app\Promar.Pos.Wpf.exe"))) {
        $BundleRoot = $ParentDir
    } elseif (Test-Path (Join-Path $ScriptDir "service\Promar.Pos.Service.exe")) {
        $BundleRoot = $ScriptDir
    } else {
        throw "Release bundle binaries not found. Run publish-windows.ps1 first or pass -BundleRoot <path>."
    }
}

$ServiceSrc = Join-Path $BundleRoot "service"
$PosAppSrc = Join-Path $BundleRoot "pos-app"
$BackOfficeSrc = Join-Path $BundleRoot "backoffice-desktop"
$ScriptsSrc = if (Test-Path (Join-Path $BundleRoot "scripts")) { Join-Path $BundleRoot "scripts" } else { $ScriptDir }

foreach ($required in @(
    (Join-Path $ServiceSrc "Promar.Pos.Service.exe"),
    (Join-Path $PosAppSrc "Promar.Pos.Wpf.exe"),
    (Join-Path $BackOfficeSrc "Promar.BackOffice.Desktop.exe")
)) {
    if (-not (Test-Path $required)) {
        throw "Required release binary missing: $required"
    }
}

if ([string]::IsNullOrWhiteSpace($BackOfficeUrl) -and -not [string]::IsNullOrWhiteSpace($CloudUrl)) {
    $BackOfficeUrl = $CloudUrl
}

Write-Host "==> [1/8] Checking existing PROMAR POS service..."
$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($null -ne $existingService -and $existingService.Status -ne "Stopped") {
    Write-Host "    Stopping existing '$ServiceName' service..."
    Stop-Service -Name $ServiceName -Force
    $existingService.WaitForStatus("Stopped", [TimeSpan]::FromSeconds(20))
}

Write-Host "==> [2/8] Installing application binaries into '$InstallRoot'..."
$ServiceDest = Join-Path $InstallRoot "POS-Service"
$PosAppDest = Join-Path $InstallRoot "POS-App"
$BackOfficeDest = Join-Path $InstallRoot "BackOffice-Desktop"
$ScriptsDest = Join-Path $InstallRoot "Scripts"

New-Item -ItemType Directory -Path $ServiceDest, $PosAppDest, $BackOfficeDest, $ScriptsDest -Force | Out-Null

# Clean target binary folders before copying so stale DLLs do not linger across upgrades.
foreach ($pair in @(
    @($ServiceSrc, $ServiceDest),
    @($PosAppSrc, $PosAppDest),
    @($BackOfficeSrc, $BackOfficeDest)
)) {
    Get-ChildItem -Path $pair[1] -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
    Copy-Item -Path (Join-Path $pair[0] "*") -Destination $pair[1] -Recurse -Force
}

foreach ($scriptFile in @("install-pos.ps1", "uninstall-pos.ps1", "backup-pos-sqlite.ps1", "verify-pos-terminal.ps1", "README.md")) {
    $srcPath = Join-Path $ScriptsSrc $scriptFile
    if (Test-Path $srcPath) {
        Copy-Item -Path $srcPath -Destination (Join-Path $ScriptsDest $scriptFile) -Force
    }
}

Write-Host "==> [3/8] Preparing data directory and configuration under '$DataRoot'..."
$BackupDir = Join-Path $DataRoot "backups"
$ServiceConfigPath = Join-Path $DataRoot "pos-service.json"
$ClientConfigPath = Join-Path $DataRoot "client-config.json"
$DatabasePath = Join-Path $DataRoot "pos.sqlite3"

New-Item -ItemType Directory -Path $DataRoot, $BackupDir -Force | Out-Null

$existingServiceConfig = $null
if (Test-Path $ServiceConfigPath) {
    try {
        $existingServiceConfig = Get-Content -Path $ServiceConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
    } catch {
        Write-Warning "Existing pos-service.json could not be parsed; a fresh file will be written."
    }
}

$shouldWriteConfig = (-not $KeepExistingConfig) -or (-not (Test-Path $ServiceConfigPath))
if ($shouldWriteConfig) {
    if ([string]::IsNullOrWhiteSpace($LocalKey)) {
        if ($null -ne $existingServiceConfig -and $null -ne $existingServiceConfig.Pos -and
            -not [string]::IsNullOrWhiteSpace($existingServiceConfig.Pos.LocalKey)) {
            $LocalKey = $existingServiceConfig.Pos.LocalKey
            Write-Host "    Preserving existing Pos.LocalKey."
        } else {
            $LocalKey = New-RandomHexKey 24
            Write-Host "    Generated new 48-char Pos.LocalKey."
        }
    }

    if ([string]::IsNullOrWhiteSpace($CloudUrl) -and $null -ne $existingServiceConfig -and $null -ne $existingServiceConfig.Pos) {
        $CloudUrl = [string]$existingServiceConfig.Pos.CloudUrl
    }
    if ([string]::IsNullOrWhiteSpace($CloudKey) -and $null -ne $existingServiceConfig -and $null -ne $existingServiceConfig.Pos) {
        $CloudKey = [string]$existingServiceConfig.Pos.CloudKey
    }
    if ([string]::IsNullOrWhiteSpace($BackOfficeUrl)) {
        $BackOfficeUrl = if (-not [string]::IsNullOrWhiteSpace($CloudUrl)) { $CloudUrl } else { "http://127.0.0.1:5173/" }
    }

    $serviceJsonObj = [ordered]@{
        Pos = [ordered]@{
            Port = $Port
            TableCount = $TableCount
            DatabasePath = $DatabasePath
            BackupDirectory = $BackupDir
            BackupRetentionDays = $BackupRetentionDays
            LocalKey = $LocalKey
            CloudUrl = $CloudUrl
            CloudKey = $CloudKey
            SyncEverySeconds = $SyncEverySeconds
            KitchenPrinter = [ordered]@{
                IpAddress = $KitchenPrinterIp
                Port = $KitchenPrinterPort
            }
            BillPrinter = [ordered]@{
                IpAddress = $BillPrinterIp
                Port = $BillPrinterPort
            }
        }
    }
    Write-Utf8NoBom $ServiceConfigPath ($serviceJsonObj | ConvertTo-Json -Depth 5)

    $clientJsonObj = [ordered]@{
        posUrl = "http://127.0.0.1:$Port"
        localKey = $LocalKey
        backOfficeUrl = $BackOfficeUrl
    }
    Write-Utf8NoBom $ClientConfigPath ($clientJsonObj | ConvertTo-Json -Depth 3)
}

# Lock down DataRoot and pos-service.json so the POS Windows user cannot read CloudKey or alter SQLite directly.
Set-RestrictedAcl -Path $DataRoot -AllowUsersRead $true
Set-RestrictedAcl -Path $BackupDir -AllowUsersRead $false
Set-RestrictedAcl -Path $ServiceConfigPath -AllowUsersRead $false
if (Test-Path $ClientConfigPath) {
    Set-RestrictedAcl -Path $ClientConfigPath -AllowUsersRead $true
}

Write-Host "==> [4/8] Registering Windows Service '$ServiceName' with automatic restart..."
$ServiceExe = Join-Path $ServiceDest "Promar.Pos.Service.exe"
$BinPathArg = "`"$ServiceExe`" --contentRoot `"$ServiceDest`""

if ($null -eq $existingService) {
    & sc.exe create $ServiceName binPath= $BinPathArg start= auto obj= "NT AUTHORITY\LocalService" DisplayName= $ServiceDisplayName | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "sc.exe create failed (exit code $LASTEXITCODE)." }
} else {
    & sc.exe config $ServiceName binPath= $BinPathArg start= auto obj= "NT AUTHORITY\LocalService" DisplayName= $ServiceDisplayName | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "sc.exe config failed (exit code $LASTEXITCODE)." }
}

& sc.exe description $ServiceName "PROMAR Restoran lokal SQLite, ESC/POS cap ve bulud sinxronizasiya servisi." | Out-Null
& sc.exe failure $ServiceName reset= 86400 actions= restart/5000/restart/15000/restart/30000 | Out-Null
& sc.exe failureflag $ServiceName 1 | Out-Null

Write-Host "==> [5/8] Enforcing Windows Firewall loopback guard for port $Port..."
$existingRule = Get-NetFirewallRule -DisplayName $FirewallRuleName -ErrorAction SilentlyContinue
if ($null -eq $existingRule) {
    New-NetFirewallRule `
        -DisplayName $FirewallRuleName `
        -Direction Inbound `
        -Action Block `
        -Protocol TCP `
        -LocalPort $Port `
        -Profile Any `
        -Description "Ensures PROMAR local POS service port $Port is never exposed beyond loopback." | Out-Null
}

Write-Host "==> [6/8] Registering daily SQLite backup Scheduled Task ('$TaskName' at $BackupTime)..."
$BackupScript = Join-Path $ScriptsDest "backup-pos-sqlite.ps1"
$Action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"$BackupScript`" -ServiceConfigPath `"$ServiceConfigPath`""
$Trigger = New-ScheduledTaskTrigger -Daily -At $BackupTime
$Settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
$Principal = New-ScheduledTaskPrincipal -UserId "NT AUTHORITY\SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings -Principal $Principal -Force | Out-Null

if (-not $SkipShortcuts) {
    Write-Host "==> [7/8] Creating Desktop shortcuts..."
    $PublicDesktop = [Environment]::GetFolderPath("CommonDesktopDirectory")
    New-DesktopShortcut `
        -ShortcutPath (Join-Path $PublicDesktop "PROMAR POS.lnk") `
        -TargetPath (Join-Path $PosAppDest "Promar.Pos.Wpf.exe") `
        -WorkingDir $PosAppDest `
        -Description "PROMAR Restoran Toxunma POS Terminali"
    New-DesktopShortcut `
        -ShortcutPath (Join-Path $PublicDesktop "PROMAR Back-office.lnk") `
        -TargetPath (Join-Path $BackOfficeDest "Promar.BackOffice.Desktop.exe") `
        -WorkingDir $BackOfficeDest `
        -Description "PROMAR Restoran Idareetme Paneli (Back-office)"
}

Write-Host "==> [8/8] Starting service, running initial backup and terminal verification..."
Start-Service -Name $ServiceName

$HealthUrl = "http://127.0.0.1:$Port/api/health"
$Ready = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $resp = Invoke-RestMethod -Uri $HealthUrl -Method Get -TimeoutSec 3
        if ($resp.status -eq "ready") {
            $Ready = $true
            break
        }
    } catch {
        Start-Sleep -Milliseconds 500
    }
}
if (-not $Ready) {
    throw "PROMAR POS service did not become ready at $HealthUrl within 15 seconds."
}

# Attempt initial cloud sync (non-fatal if terminal is offline during installation).
try {
    $cfg = Get-Content -Path $ServiceConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if (-not [string]::IsNullOrWhiteSpace($cfg.Pos.CloudUrl)) {
        $syncResp = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/sync" -Method Post `
            -Headers @{ "X-Promar-Key" = $cfg.Pos.LocalKey } -TimeoutSec 15
        Write-Host "    Initial sync: status=$($syncResp.status), products=$($syncResp.products), staff=$($syncResp.staff)"
    }
} catch {
    Write-Warning "Initial cloud sync skipped/offline: $($_.Exception.Message)"
}

& $BackupScript -ServiceConfigPath $ServiceConfigPath
& (Join-Path $ScriptsDest "verify-pos-terminal.ps1") -ServiceConfigPath $ServiceConfigPath

Write-Host ""
Write-Host "INSTALL COMPLETE: PROMAR POS terminal is ready."
Write-Host "  Service:     $ServiceName (http://127.0.0.1:$Port)"
Write-Host "  POS App:     $(Join-Path $PosAppDest 'Promar.Pos.Wpf.exe')"
Write-Host "  Back-office: $(Join-Path $BackOfficeDest 'Promar.BackOffice.Desktop.exe')"
Write-Host "  Config:      $ServiceConfigPath"
Write-Host "  Backups:     $BackupDir"
