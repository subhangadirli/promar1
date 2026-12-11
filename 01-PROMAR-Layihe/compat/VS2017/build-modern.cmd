@echo off
setlocal
for %%I in ("%~dp0..\..") do set "PROMAR_ROOT=%%~fI"
set "PROMAR_NODE=%PROMAR_ROOT%\.tools\node-v24.22.3-win-x64"
set "PROMAR_NPM="
if exist "%PROMAR_NODE%\npm.cmd" (
    set "PROMAR_NPM=%PROMAR_NODE%\npm.cmd"
    set "PATH=%PROMAR_NODE%;%PATH%"
) else (
    for %%I in (npm.cmd) do set "PROMAR_NPM=%%~$PATH:I"
)
if not defined PROMAR_NPM (
    echo npm.cmd was not found. Install Node.js with npm and add it to PATH. 1>&2
    exit /b 1
)

if /I "%~1"=="restore-web" goto restore_web
if /I "%~1"=="Debug" goto build
if /I "%~1"=="Release" goto build
echo Unsupported PROMAR build configuration. Use Debug or Release. 1>&2
exit /b 2

:build
set "PROMAR_DOTNET=%PROMAR_ROOT%\.tools\dotnet\dotnet.exe"
if not exist "%PROMAR_DOTNET%" set "PROMAR_DOTNET=dotnet.exe"
rem The modern SDK resolves its own tools independently from the launching IDE.
set "MSBuildSDKsPath="
set "MSBUILD_EXE_PATH="
set "MSBuildExtensionsPath="
set "MSBuildExtensionsPath32="
set "MSBuildExtensionsPath64="
set "VisualStudioVersion="
set "BuildingInsideVisualStudio="
set "VSToolsPath="
set "DOTNET_MSBUILD_SDK_RESOLVER_CLI_DIR="
set "DOTNET_MSBUILD_SDK_RESOLVER_SDKS_DIR="
set "DOTNET_MSBUILD_SDK_RESOLVER_SDKS_VER="
set "DOTNET_CLI_UI_LANGUAGE=en-US"
echo Building PROMAR with the .NET SDK and Vite.
"%PROMAR_DOTNET%" build "%PROMAR_ROOT%\Promar.Resto.slnx" --configuration "%~1" --artifacts-path "%PROMAR_ROOT%\artifacts\vs2017" --nologo
if errorlevel 1 exit /b %errorlevel%
pushd "%PROMAR_ROOT%\src\Promar.BackOffice" || exit /b 1
call "%PROMAR_NPM%" run build
set "PROMAR_RESULT=%errorlevel%"
popd
exit /b %PROMAR_RESULT%

:restore_web
pushd "%PROMAR_ROOT%\src\Promar.BackOffice" || exit /b 1
call "%PROMAR_NPM%" ci --no-audit --no-fund
set "PROMAR_RESULT=%errorlevel%"
popd
exit /b %PROMAR_RESULT%
