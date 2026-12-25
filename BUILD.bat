@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title CLAPPY - build

where node >nul 2>nul
if errorlevel 1 (
  echo [CHYBA] Node.js neni nainstalovany. Stahni verzi LTS z https://nodejs.org
  pause
  exit /b 1
)

echo.
echo  1 = Spustit aplikaci (test)
echo  2 = Sestavit EXE (instalator + portable)
echo  3 = Sestavit APK pro Android (test instalator)
echo.
set /p VOLBA="Vyber 1, 2 nebo 3: "

if "%VOLBA%"=="3" (
  node build-apk.js
  if errorlevel 1 ( pause & exit /b 1 )
  start "" "dist"
  pause
  exit /b 0
)

if not exist node_modules (
  echo Instaluji zavislosti, poprve to chvili trva...
  call npm install
  if errorlevel 1 ( echo [CHYBA] npm install selhal. & pause & exit /b 1 )
)

if "%VOLBA%"=="1" (
  call npm start
  goto :eof
)

call npm run dist
if errorlevel 1 ( echo [CHYBA] Sestaveni selhalo. Smaz slozky node_modules a dist a zkus znovu. & pause & exit /b 1 )

echo.
echo HOTOVO - ve slozce dist:
echo   CLAPPY-Setup-*.exe     = instalator
echo   CLAPPY-Portable-*.exe  = bez instalace
start "" "dist"
pause
endlocal
