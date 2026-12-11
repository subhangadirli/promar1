<#
.SYNOPSIS
    Publishes Promar.Pos.Service, Promar.Pos.Wpf, and Promar.BackOffice.Desktop into a
    single Windows POS terminal release bundle (and optional ZIP archive).

.EXAMPLE
    .\publish-windows.ps1 -SelfContained -CreateZip
#>
[CmdletBinding()]
param(
    [string]$OutputDir = "",
    [ValidateSet("Debug", "Release")]
    [string]$Configuration = "Release",
    [string]$Runtime = "win-x64",
    [switch]$SelfContained,
    [switch]$NoRestore,
    [switch]$CreateZip
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = (Resolve-Path (Join-Path $ScriptDir "..\..")).Path
if ([string]::IsNullOrWhiteSpace($OutputDir)) {
    $OutputDir = Join-Path $ProjectRoot "artifacts\publish\pos-windows"
}

if (Test-Path $OutputDir) {
    Remove-Item -Path $OutputDir -Recurse -Force
}

$ServiceOut = Join-Path $OutputDir "service"
$PosAppOut = Join-Path $OutputDir "pos-app"
$BackOfficeOut = Join-Path $OutputDir "backoffice-desktop"
$ScriptsOut = Join-Path $OutputDir "scripts"
New-Item -ItemType Directory -Path $ServiceOut, $PosAppOut, $BackOfficeOut, $ScriptsOut -Force | Out-Null

$SelfContainedVal = if ($SelfContained) { "true" } else { "false" }

function Invoke-DotnetPublish([string]$ProjectRelative, [string]$OutPath) {
    $csproj = Join-Path $ProjectRoot $ProjectRelative
    $args = @(
        "publish", $csproj,
        "-c", $Configuration,
        "-r", $Runtime,
        "--self-contained", $SelfContainedVal,
        "-o", $OutPath
    )
    if ($NoRestore) { $args += "--no-restore" }
    & dotnet @args
    if ($LASTEXITCODE -ne 0) {
        throw "dotnet publish failed for $ProjectRelative (exit code $LASTEXITCODE)."
    }
}

Write-Host "==> [1/4] Publishing Promar.Pos.Service ($Runtime, self-contained=$SelfContainedVal)..."
Invoke-DotnetPublish "src\Promar.Pos.Service\Promar.Pos.Service.csproj" $ServiceOut

Write-Host "==> [2/4] Publishing Promar.Pos.Wpf ($Runtime)..."
Invoke-DotnetPublish "src\Promar.Pos.Wpf\Promar.Pos.Wpf.csproj" $PosAppOut

Write-Host "==> [3/4] Publishing Promar.BackOffice.Desktop ($Runtime)..."
Invoke-DotnetPublish "src\Promar.BackOffice.Desktop\Promar.BackOffice.Desktop.csproj" $BackOfficeOut

Write-Host "==> [4/4] Copying installer scripts and config templates..."
$ScriptFiles = @(
    "install-pos.ps1",
    "uninstall-pos.ps1",
    "backup-pos-sqlite.ps1",
    "verify-pos-terminal.ps1",
    "pos-service.example.json",
    "client-config.example.json",
    "README.md"
)
foreach ($f in $ScriptFiles) {
    Copy-Item -Path (Join-Path $ScriptDir $f) -Destination $ScriptsOut -Force
}

$GitSha = "unknown"
try {
    $sha = & git -C $ProjectRoot rev-parse --short HEAD 2>$null
    if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrWhiteSpace($sha)) {
        $GitSha = $sha.Trim()
    }
} catch {}

$ReleaseInfo = @(
    "Component: PROMAR Windows POS Release Bundle (Pos.Service + Pos.Wpf + BackOffice.Desktop)"
    "Configuration: $Configuration"
    "Runtime: $Runtime"
    "SelfContained: $SelfContainedVal"
    "Commit: $GitSha"
    "BuiltAtUtc: $((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))"
) -join "`r`n"
Set-Content -Path (Join-Path $OutputDir "RELEASE-INFO.txt") -Value $ReleaseInfo -Encoding UTF8

if ($CreateZip) {
    $ZipPath = "$OutputDir.zip"
    if (Test-Path $ZipPath) { Remove-Item -Path $ZipPath -Force }
    Compress-Archive -Path $OutputDir -DestinationPath $ZipPath -CompressionLevel Optimal
    Write-Host "==> Archive created: $ZipPath"
}

Write-Host "==> Done. Windows POS release bundle ready at: $OutputDir"
