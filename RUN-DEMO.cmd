@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules (
  echo Dependencies are missing. Run SETUP-WINDOWS.cmd first.
  pause
  exit /b 1
)
if not exist .env copy .env.example .env
call npm run dev
