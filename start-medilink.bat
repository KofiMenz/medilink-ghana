@echo off
REM MediLink Ghana - start API server and Metro bundler.
REM Keep the windows open while using the app. Close them to stop.
cd /d "%~dp0"
setlocal enabledelayedexpansion

REM Detect this PC's LAN IP (first IPv4 on a wireless/ethernet adapter)
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R /C:"IPv4"') do (
  set "LAN_IP=%%a"
  set "LAN_IP=!LAN_IP: =!"
  goto :gotip
)
:gotip
if not defined LAN_IP set "LAN_IP=127.0.0.1"

set API_PORT=4101
set EXPO_PUBLIC_API_URL=http://%LAN_IP%:%API_PORT%

echo  LAN IP: %LAN_IP%
echo  API:     %EXPO_PUBLIC_API_URL%
echo  Metro:   exp://%LAN_IP%:8081  (Expo Go, same Wi-Fi)
echo.

start "MediLink API %API_PORT%" cmd /k "set PORT=%API_PORT%&& node server\index.mjs"
timeout /t 2 /nobreak >nul
start "MediLink Metro" cmd /k "set EXPO_PUBLIC_API_URL=%EXPO_PUBLIC_API_URL%&& npx expo start --lan"

REM Optional public tunnel (needs cloudflared; URL changes each run):
REM "%USERPROFILE%\OneDrive\Documents\cloudflared.exe" tunnel --url http://localhost:%API_PORT% --no-autoupdate
pause
