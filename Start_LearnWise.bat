@echo off
title AdHue Server
cd /d "%~dp0"
echo ========================================================
echo Starting AdHue...
echo Access at: http://localhost:3000
echo ========================================================
start "" "http://localhost:3000"
call npm install
call npm start
pause

