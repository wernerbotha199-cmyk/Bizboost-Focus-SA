@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies...
  call npm install || (echo npm install failed.& pause & exit /b 1)
)
call npm run check || (echo Source checks failed.& pause & exit /b 1)
call npm run build || (echo Production build failed.& pause & exit /b 1)
echo Build complete. Production files are in dist\.
echo Configure .env with NODE_ENV=production, APP_ORIGIN and a secure JWT_SECRET before running npm start.
pause
