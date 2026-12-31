@echo off
title SutraFlow Sovereign Desktop (%~dp0)
cd /d "%~dp0"
set ELECTRON_RUN_AS_NODE=
echo ===================================================================
echo   SUTRAFLOW SOVEREIGN DESKTOP (%~dp0)
echo ===================================================================
echo.
echo [*] Launching SutraFlow Electron Desktop Application...
node scripts/electron-dev.cjs
exit /b %ERRORLEVEL%
