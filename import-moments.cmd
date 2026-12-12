@echo off
setlocal
if "%~1"=="" (
  echo Drag one or more photos from outside the website onto this file.
  pause
  exit /b 1
)
uv run --script "%~dp0tools\import_moments.py" %*
if errorlevel 1 (
  pause
  exit /b 1
)
pause
