@echo off
setlocal EnableDelayedExpansion
title Nepal Online Sewa - local website
cd /d "%~dp0apps\web"
echo.
echo  Nepal Online Sewa - starting the website on this computer
echo  ==========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Install the LTS version from https://nodejs.org, then double-click this file again.
  start "" https://nodejs.org
  pause
  exit /b 1
)
for /f "tokens=1 delims=v." %%v in ('node -v') do set NODEMAJOR=%%v
if %NODEMAJOR% LSS 20 (
  echo Your Node.js is too old. Install the LTS version from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo [1/3] Installing packages. First time only, this takes a few minutes...
  call npm ci
  if errorlevel 1 ( echo Package install failed. Check your internet connection and try again. & pause & exit /b 1 )
)

echo [2/3] Preparing the local database...
cmd /c "set CI=true&& npx wrangler d1 migrations apply nepalonlinesewa --local"
if errorlevel 1 ( echo Database setup failed. & pause & exit /b 1 )

if not exist ".wrangler\admin-ready.txt" (
  echo.
  echo Create your admin login for http://localhost:3000/admin
  echo This login is only for the copy on this computer.
  set /p ADMIN_EMAIL=  Email: 
  set /p ADMIN_NAME=  Your name: 
  call npm run admin:create -- --email "!ADMIN_EMAIL!" --name "!ADMIN_NAME!" --role super_admin --local
  if errorlevel 1 ( echo Admin account was not created. Run this file again to retry. & pause & exit /b 1 )
  echo created> ".wrangler\admin-ready.txt"
)

echo.
echo [3/3] Starting the website...
echo   Website:      http://localhost:3000
echo   Track order:  http://localhost:3000/track-order
echo   Admin panel:  http://localhost:3000/admin
echo   Keep this window open. Close it to stop the website.
echo.
start "" cmd /c "timeout /t 12 >nul & start http://localhost:3000"
call npm run dev
pause
