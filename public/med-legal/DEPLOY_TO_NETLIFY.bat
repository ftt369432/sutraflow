@echo off
TITLE Deploy SutraFlow CA Workers' Comp Reference to Netlify
color 0A
echo ===============================================================================
echo     🏛️ SUTRAFLOW CALIFORNIA WORKERS' COMP REFERENCE & TRIAL SUITE
echo                         PRODUCTION NETLIFY DEPLOY
echo ===============================================================================
echo.
echo Packaging and deploying to Netlify Production...
echo Working directory: %~dp0
echo.
cd /d "%~dp0"
netlify deploy --prod --dir .
echo.
echo ===============================================================================
echo Deployment command complete. Check output above for live URL.
echo ===============================================================================
pause

