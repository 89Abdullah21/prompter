@echo off
rem Double-click to start the backend. The first run also installs and sets everything up.
cd /d "%~dp0"
title AI Prompt Enhancer backend

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  goto end
)
if not exist node_modules (
  call npm install
  if errorlevel 1 goto end
)
if not exist server\.env.local (
  call npm run setup
  if errorlevel 1 goto end
)
echo Starting. When it says "Ready", leave this window open. Close it to stop the backend.
call npm start

:end
pause
