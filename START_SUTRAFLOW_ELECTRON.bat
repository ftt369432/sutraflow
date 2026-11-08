@echo off
title SutraFlow Sovereign Desktop (Travel Drive E:\)
cd /d "%~dp0"
set ELECTRON_RUN_AS_NODE=
echo ===================================================================
echo   SUTRAFLOW SOVEREIGN DESKTOP (TRAVEL DRIVE E:\sutraflow)
echo ===================================================================
echo.
echo [*] Launching SutraFlow Electron Desktop Application...
node scripts/electron-dev.cjs
pause
