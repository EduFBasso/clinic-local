@echo off
setlocal
chcp 65001 >nul
title Clinic Local - Frontend Vite

set ROOT=%~dp0..\..
cd /d "%ROOT%\frontend"

set SERVICE_MODE=0
if /I "%~1"=="--service" set SERVICE_MODE=1
set NPM_EXE=%ProgramFiles%\nodejs\npm.cmd
if not exist "%NPM_EXE%" set NPM_EXE=npm.cmd

:: Verificar node_modules
if not exist "node_modules" (
    echo ERRO: node_modules nao encontrado.
    echo Execute scripts\windows\setup.bat primeiro.
    if not "%SERVICE_MODE%"=="1" pause
    exit /b 1
)

echo.
echo ============================================================
echo  Frontend Vite - http://localhost:5173
echo  Pressione Ctrl+C para encerrar.
echo ============================================================
echo.

if "%SERVICE_MODE%"=="1" (
    call "%NPM_EXE%" run dev -- --host 0.0.0.0 --port 5173 --strictPort
    exit /b %errorlevel%
)

call "%NPM_EXE%" run dev
pause

