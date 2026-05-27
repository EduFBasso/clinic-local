@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul

:: ============================================================
:: clinic-local - Configuracao inicial no Windows
:: Execute UMA vez apos copiar a pasta do pen drive.
:: ============================================================

set ROOT=%~dp0..\..
cd /d "%ROOT%"

echo.
echo ============================================================
echo  clinic-local - Configuracao inicial (Windows)
echo ============================================================
echo.

:: --- 1. Verificar Python ---
python --version >nul 2>&1
if errorlevel 1 (
    echo ERRO: Python nao encontrado no PATH.
    echo Instale Python 3.11+ em https://www.python.org/downloads/
    echo Na instalacao, marque "Add Python to PATH".
    pause
    exit /b 1
)
echo [OK] Python encontrado.

:: --- 2. Verificar Node.js ---
node --version >nul 2>&1
if errorlevel 1 (
    echo ERRO: Node.js nao encontrado no PATH.
    echo Instale Node.js 20+ em https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js encontrado.

:: --- 3. Criar virtualenv Python ---
if exist ".venv" (
    echo [OK] Ambiente virtual .venv ja existe - pulando criacao.
) else (
    echo Criando ambiente virtual Python em .venv ...
    python -m venv .venv
    if errorlevel 1 (
        echo ERRO ao criar virtualenv. Verifique o Python instalado.
        pause
        exit /b 1
    )
    echo [OK] Ambiente virtual criado.
)

:: --- 4. Instalar dependencias Python ---
echo Instalando dependencias Python (backend/requirements.txt) ...
call .venv\Scripts\activate.bat
pip install -r backend\requirements.txt --quiet
if errorlevel 1 (
    echo ERRO ao instalar dependencias Python.
    pause
    exit /b 1
)
echo [OK] Dependencias Python instaladas.

:: --- 5. Copiar .env se nao existir ---
if not exist ".env" (
    if exist ".env.windows.example" (
        copy ".env.windows.example" ".env" >nul
        echo [OK] .env criado a partir de .env.windows.example.
        echo      ATENCAO: Revise o arquivo .env antes de continuar.
    ) else (
        echo AVISO: Arquivo .env nao encontrado.
        echo        Crie manualmente o arquivo .env na raiz do projeto.
        echo        Veja o arquivo WINDOWS_SETUP.md para o conteudo necessario.
    )
) else (
    echo [OK] Arquivo .env ja existe.
)

:: --- 6. Migracoes Django ---
echo Aplicando migracoes do banco de dados ...
cd backend
python manage.py migrate --run-syncdb
if errorlevel 1 (
    echo ERRO ao aplicar migracoes.
    pause
    exit /b 1
)
cd ..
echo [OK] Banco de dados atualizado.

:: --- 7. Instalar dependencias Node ---
echo Instalando dependencias do frontend (npm install) ...
cd frontend
npm install --silent
if errorlevel 1 (
    echo ERRO ao instalar dependencias npm.
    pause
    exit /b 1
)
cd ..
echo [OK] Dependencias npm instaladas.

:: --- 8. Criar .env do frontend se nao existir ---
if not exist "frontend\.env.development" (
    echo VITE_API_BASE=http://localhost:8000 > frontend\.env.development
    echo [OK] frontend\.env.development criado.
) else (
    echo [OK] frontend\.env.development ja existe.
)

echo.
echo ============================================================
echo  Configuracao concluida!
echo  Agora execute start_backend.bat e start_frontend.bat
echo  (em janelas separadas do CMD).
echo ============================================================
echo.
pause

