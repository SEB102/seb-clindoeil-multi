@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est necessaire : https://nodejs.org
  pause
  exit /b 1
)
echo Lancez loopMIDI et creez un port avant d'utiliser la sortie MIDI.
start "" cmd /c "timeout /t 2 >nul & start msedge http://localhost:8805/"
node server.js
pause
