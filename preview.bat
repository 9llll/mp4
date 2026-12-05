@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PORT=8899"
set "PYEXE=python"
where python >nul 2>nul
if errorlevel 1 set "PYEXE=py -3"
if errorlevel 1 if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"

echo.
echo   Local preview starting...
echo   Music  http://127.0.0.1:%PORT%/music.html
echo   Video  http://127.0.0.1:%PORT%/index.html
echo.
echo   Close this window to stop the server.
echo.

start "" "http://127.0.0.1:%PORT%/music.html"
%PYEXE% -m http.server %PORT% --bind 127.0.0.1
