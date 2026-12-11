@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Install Node.js 22 LTS from https://nodejs.org/ & pause & exit /b 1)
where npm >nul 2>nul || (echo npm is not available. Reinstall Node.js with npm included. & pause & exit /b 1)
if not exist .env copy .env.example .env
if not exist node_modules (
  echo Installing project dependencies. This requires internet access on first run...
  call npm install || (echo Dependency installation failed. Check internet access and Node.js version. & pause & exit /b 1)
)
echo.
echo Setup complete. Edit .env and change JWT_SECRET and ADMIN_PASSWORD before starting.
echo Then run RUN-DEMO.cmd.
pause
