@echo off
rem Starts the Code rain display and opens it. Close the "Code rain" window to stop it.
title Code rain
cd /d "%~dp0"
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:4791"
node server.mjs
if errorlevel 1 pause
