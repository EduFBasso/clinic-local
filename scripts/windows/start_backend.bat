@echo off
setlocal
chcp 65001 >nul
title Clinic Local - Backend Django

set ROOT=%~dp0..\..
cd /d "%ROOT%"

set SERVICE_MODE=0
if /I "%~1"=="--service" set SERVICE_MODE=1
set PYTHON_EXE=%ROOT%\.venv\Scripts\python.exe

:: Verificar ambiente virtual
if not exist "%PYTHON_EXE%" (
    echo ERRO: Ambiente virtual nao encontrado.
    echo Execute scripts\windows\setup.bat primeiro.
    if not "%SERVICE_MODE%"=="1" pause
    exit /b 1
)

cd backend

echo.
echo ============================================================
echo  Backend Django - http://localhost:8000
echo  Pressione Ctrl+C para encerrar.
echo ============================================================
echo.

if "%SERVICE_MODE%"=="1" (
    "%PYTHON_EXE%" manage.py runserver 0.0.0.0:8000
    exit /b %errorlevel%
)

"%PYTHON_EXE%" manage.py runserver 8000
pause

