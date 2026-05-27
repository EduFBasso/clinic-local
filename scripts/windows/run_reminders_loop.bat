@echo off
setlocal
chcp 65001 >nul
title Clinic Local - Telegram Reminders Loop

set ROOT=%~dp0..\..
cd /d "%ROOT%"

if not exist ".venv\Scripts\python.exe" (
    echo ERRO: Ambiente virtual nao encontrado.
    echo Execute scripts\windows\setup.bat primeiro.
    exit /b 1
)

:loop
echo [%date% %time%] Executando send_reminders...
.venv\Scripts\python.exe backend\manage.py send_reminders
if errorlevel 1 (
    echo [%date% %time%] AVISO: send_reminders retornou erro. Nova tentativa em 60s.
)

timeout /t 60 /nobreak >nul
goto loop

