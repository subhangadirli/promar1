<#
.SYNOPSIS
    Cleanly removes the PROMAR POS Windows Service, Scheduled Task, Firewall rule,
    Desktop shortcuts, and program binaries. By default preserves SQLite data and
    backups under C:\ProgramData\PROMAR\POS unless -PurgeData is explicitly specified.
#>
#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [string]$InstallRoot = "C:\Program Files\PROMAR",
    [string]$DataRoot = "C:\ProgramData\PROMAR\POS",
    [int]$Port = 5179,
    [switch]$PurgeData
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$ServiceName = "PROMAR POS"
$TaskName = "PROMAR POS Daily Backup"
$FirewallRuleName = "PROMAR POS Service - Block External Port $Port"

$svc = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($null -ne $svc) {
    if ($svc.Status -ne "Stopped") {
        Write-Host "==> Stopping Windows Service '$ServiceName'..."
        Stop-Service -Name $ServiceName -Force
        $svc.WaitForStatus("Stopped", [TimeSpan]::FromSeconds(20))
    }
    Write-Host "==> Removing Windows Service '$ServiceName'..."
    & sc.exe delete $ServiceName | Out-Null
}

if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
    Write-Host "==> Removing Scheduled Task '$TaskName'..."
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
}

$fwRule = Get-NetFirewallRule -DisplayName $FirewallRuleName -ErrorAction SilentlyContinue
if ($null -ne $fwRule) {
    Write-Host "==> Removing Firewall rule '$FirewallRuleName'..."
    Remove-NetFirewallRule -DisplayName $FirewallRuleName
}

$PublicDesktop = [Environment]::GetFolderPath("CommonDesktopDirectory")
foreach ($lnk in @("PROMAR POS.lnk", "PROMAR Back-office.lnk")) {
    $lnkPath = Join-Path $PublicDesktop $lnk
    if (Test-Path $lnkPath) { Remove-Item -Path $lnkPath -Force }
}

if (Test-Path $InstallRoot) {
    Write-Host "==> Removing binaries under '$InstallRoot'..."
    Remove-Item -Path $InstallRoot -Recurse -Force
}

if ($PurgeData) {
    if (Test-Path $DataRoot) {
        Write-Warning "Purging SQLite database, config, and backups at '$DataRoot'..."
        Remove-Item -Path $DataRoot -Recurse -Force
    }
} else {
    Write-Host "==> Preserved SQLite database and backups at '$DataRoot'. Pass -PurgeData to delete them."
}

Write-Host "UNINSTALL COMPLETE."
