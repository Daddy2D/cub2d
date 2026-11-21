@echo off
cd /d "%~dp0"
if not defined PORT set PORT=8080
if not defined HOST set HOST=0.0.0.0
if not defined APP_DIST set APP_DIST=dist
if not defined DB_PATH set DB_PATH=cuboro.sqlite
if not exist "node\bin\node.exe" (
  echo Не найден node\bin\node.exe. Распакуйте портативную сборку целиком.
  pause
  exit /b 1
)
"node\bin\node.exe" dist-server\index.cjs
pause
