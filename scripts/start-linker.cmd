@echo off
rem Linker - produkcja: baza (Docker), OCR na 3201 i serwer HTTPS na 3443 dla komputera i telefonu.
rem   start-linker.cmd          start (build tylko, gdy go brak)
rem   start-linker.cmd build    przebuduj i start (po zmianach w kodzie)
rem Zamkniecie tego okna zatrzymuje serwer.
title Linker
cd /d "%~dp0.."

docker info >nul 2>&1
if not errorlevel 1 goto docker_ready
echo Uruchamiam Docker Desktop...
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
:wait_docker
timeout /t 3 /nobreak >nul
docker info >nul 2>&1
if errorlevel 1 goto wait_docker
:docker_ready
call npm run db:up
if errorlevel 1 (echo Baza nie wystartowala. & pause & exit /b 1)

for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:"127.0.0.1:3201 .*LISTENING"') do taskkill /PID %%p /F >nul 2>&1
if exist "ocr-service\.venv\Scripts\python.exe" (
	start "Linker OCR" /min ocr-service\.venv\Scripts\python ocr-service\server.py
) else (
	echo Brak uslugi OCR ^(ocr-service\.venv^) - skaner uzyje tesseract.js.
)

if /i "%~1"=="build" goto build
if not exist ".next\BUILD_ID" goto build
goto run

:build
echo Buduje aplikacje (1-3 min)...
call npm run build
if errorlevel 1 (echo Build nieudany. Sprawdz bledy powyzej. & pause & exit /b 1)

:run
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":3443 .*LISTENING"') do (
	echo Zatrzymuje poprzedni serwer Linkera ^(PID %%p^)...
	taskkill /PID %%p /F >nul 2>&1
)
call npx tsx scripts/make-lan-cert.ts
if errorlevel 1 (pause & exit /b 1)
start "" /b cmd /c "timeout /t 8 /nobreak >nul & start "" https://localhost:3443"
echo.
echo Zamknij to okno, zeby zatrzymac serwer.
echo.
call npx tsx scripts/https-server.ts
pause
