@echo off
rem Registers a Windows scheduled task that runs one sync pass every 2 minutes, as SYSTEM,
rem whether or not anyone is logged in. Run this from an Administrator command prompt.
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo Python not found on PATH. Install Python 3.8+ first.
  exit /b 1
)
for /f "delims=" %%P in ('where python') do (
  set "PY=%%P"
  goto :found
)
:found
if not exist "config.ini" (
  echo config.ini is missing. Copy config.example.ini to config.ini and fill it in first.
  exit /b 1
)

schtasks /Create /F /TN "QMIS eSSL Sync" /SC MINUTE /MO 2 /RU SYSTEM ^
  /TR "\"%PY%\" \"%~dp0essl_sync_agent.py\" once --config \"%~dp0config.ini\""
if errorlevel 1 exit /b 1

echo.
echo Task "QMIS eSSL Sync" created (every 2 minutes). Log: %~dp0essl_sync_agent.log
echo Remove with: schtasks /Delete /TN "QMIS eSSL Sync" /F
