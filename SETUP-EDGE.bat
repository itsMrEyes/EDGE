@echo off
setlocal EnableExtensions
title EDGE - Windows x64 Installer
color 0A
cd /d "%~dp0"

set "LOG=%~dp0SETUP-EDGE.log"
> "%LOG%" echo EDGE Windows x64 build log
>> "%LOG%" echo Started: %DATE% %TIME%
>> "%LOG%" echo Project: %CD%

echo.
echo  =====================================================
echo                  EDGE - EASY SETUP
echo  This will build your Windows x64 installer.
echo  =====================================================
echo.
echo A working internet connection is required for the first build.
echo This script installs the build tools, builds EDGE, and creates the EXE.
echo Your existing project files and user data are not deleted.
echo.

if not exist "package.json" (
  echo [ERROR] package.json not found.
  echo Extract the entire ZIP, then run this BAT from the EDGE project folder.
  goto :failed
)

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is missing.
  echo Install Node.js 22.22 LTS or newer, then run this file again.
  echo https://nodejs.org/
  goto :failed
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm is missing. Reinstall Node.js with npm included.
  goto :failed
)

node -e "const v=process.versions.node.split('.').map(Number);process.exit((v[0]>22||(v[0]===22&&v[1]>=22))?0:1)" >nul 2>nul
if errorlevel 1 (
  echo [ERROR] EDGE requires Node.js 22.22 or newer.
  echo Your current version:
  node --version
  echo Install Node.js 22.22+ LTS from https://nodejs.org/
  goto :failed
)

echo.
echo Detected tools:
node --version
npm --version
>> "%LOG%" node --version
>> "%LOG%" npm --version

echo.
echo [1/3] Checking the dependency lockfile...
if exist "package-lock.json" (
  node -e "const l=require('./package-lock.json');process.exit(l.packages&&l.packages['node_modules/electron']&&l.packages['node_modules/electron-builder']?0:1)" >nul 2>nul
  if errorlevel 1 (
    echo Found an old lockfile from before Electron was added. Rebuilding it...
    del /f /q "package-lock.json"
  )
)

echo [1/3] Installing the exact project dependencies...
echo This may take a few minutes. Please keep this window open.
call npm install --include=dev --no-audit --no-fund >> "%LOG%" 2>&1
if errorlevel 1 goto :failed

if not exist "node_modules\electron\install.js" (
  echo [ERROR] Electron package was not installed correctly.
  goto :failed
)

if not exist "node_modules\electron\dist\electron.exe" (
  echo [2/3] Downloading the bundled Electron runtime...
  call node "node_modules\electron\install.js" >> "%LOG%" 2>&1
  if errorlevel 1 goto :failed
)

if not exist "node_modules\electron\dist\electron.exe" (
  echo [ERROR] Electron runtime is still missing after installation.
  echo Check your internet connection, proxy, or antivirus quarantine.
  goto :failed
)

echo.
echo [2/3] Building the EDGE desktop application and NSIS installer...
call npm run dist:win >> "%LOG%" 2>&1
if errorlevel 1 goto :failed

echo.
echo [3/3] Verifying the installer...
set "INSTALLER="
for /f "delims=" %%F in ('dir /b /a-d /o-d "release\EDGE-Setup-*-x64.exe" 2^>nul') do (
  set "INSTALLER=release\%%F"
  goto :found
)

:found
if not defined INSTALLER (
  echo [ERROR] Build ended but no EDGE-Setup-*-x64.exe was found in release.
  goto :failed
)

echo.
echo  =====================================================
echo   SUCCESS - EDGE installer created:
echo   %CD%\%INSTALLER%
echo  =====================================================
echo.
echo Opening the installer folder...
explorer.exe /select,"%CD%\%INSTALLER%"
echo.
echo Build log: %LOG%
pause
exit /b 0

:failed
echo.
echo  =====================================================
echo   SETUP FAILED
echo  =====================================================
echo.
echo The detailed error log is here:
echo %LOG%
echo.
if exist "%LOG%" (
  echo ---------------- LAST LOG OUTPUT ----------------
  powershell -NoProfile -Command "Get-Content -LiteralPath '%LOG%' -Tail 70"
  echo -------------------------------------------------
)
echo.
echo Send SETUP-EDGE.log if you want me to pinpoint the remaining error.
pause
exit /b 1
