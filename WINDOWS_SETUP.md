# Guia de Instalacao — Windows (Modo Local)

Este guia cobre a operacao local do projeto no Windows, incluindo:
- setup inicial apos copia por pen drive;
- execucao automatica no boot via NSSM;
- notificacoes Telegram em loop local;
- manutencao com acesso remoto (AnyDesk).

## Pre-requisitos

Instale no Windows:

| Programa | Versao minima | Link |
|---|---|---|
| Python | 3.11+ | https://www.python.org/downloads/ |
| Node.js | 20 LTS | https://nodejs.org/ |
| NSSM | estavel atual | https://nssm.cc/download |
| AnyDesk | estavel atual | https://anydesk.com/pt/downloads/windows |

Importante no Python: marcar "Add Python to PATH" no instalador.

## Verificacao rapida da copia por pen drive

Depois de copiar a pasta para o computador (ex.: `C:\clinic-local`), confira:

1. Existe `backend\db.sqlite3` (banco local com dados).
2. Existe `.env.windows.example` na raiz.
3. Pode haver arquivos `._setup.bat`, `._start_backend.bat`, `._start_frontend.bat` em `scripts\windows`.

Os arquivos `._*` sao metadados de copia e podem ser removidos com seguranca.

## Instalacao inicial

1. No diretorio raiz, copie `.env.windows.example` para `.env` e ajuste pelo menos `PROF_NAME`.
2. Abra CMD ou PowerShell como Administrador.
3. Execute:

```cmd
cd C:\clinic-local
scripts\windows\setup.bat
```

O script faz:
- cria `.venv`;
- instala dependencias Python;
- aplica migracoes;
- instala dependencias do frontend;
- cria `frontend\.env.development` com `VITE_API_BASE=http://localhost:8000`.

## Uso manual (quando quiser abrir por terminal)

Backend:

```cmd
C:\clinic-local\scripts\windows\start_backend.bat
```

Frontend:

```cmd
C:\clinic-local\scripts\windows\start_frontend.bat
```

Abrir: http://localhost:5173

## Operacao automatica no boot com NSSM (recomendado)

Objetivo: deixar os processos sempre ativos ao ligar o computador.

### 1) Servico do Backend

```cmd
nssm install ClinicBackend C:\clinic-local\scripts\windows\start_backend.bat --service
nssm set ClinicBackend AppDirectory C:\clinic-local
nssm set ClinicBackend Start SERVICE_AUTO_START
```

### 2) Servico do Frontend

```cmd
nssm install ClinicFrontend C:\clinic-local\scripts\windows\start_frontend.bat --service
nssm set ClinicFrontend AppDirectory C:\clinic-local\frontend
nssm set ClinicFrontend Start SERVICE_AUTO_START
```

### 3) Servico dos lembretes Telegram

Esse servico usa o script `scripts\windows\run_reminders_loop.bat`, que executa `send_reminders` continuamente a cada 60 segundos.

```cmd
nssm install ClinicTelegramReminders C:\clinic-local\scripts\windows\run_reminders_loop.bat
nssm set ClinicTelegramReminders AppDirectory C:\clinic-local
nssm set ClinicTelegramReminders Start SERVICE_AUTO_START
```

### 4) Iniciar e validar servicos

```cmd
nssm start ClinicBackend
nssm start ClinicFrontend
nssm start ClinicTelegramReminders

nssm status ClinicBackend
nssm status ClinicFrontend
nssm status ClinicTelegramReminders
```

### 5) Variaveis obrigatorias para Telegram

No `.env`, validar:

```env
TELEGRAM_BOT_TOKEN=...
APPOINTMENT_REMINDERS_ENABLED=True
```

Se `APPOINTMENT_REMINDERS_ENABLED=False`, o comando roda mas nao envia notificacoes.

## Atualizacao do projeto por pen drive

Quando chegar nova versao:

1. Parar servicos:

```cmd
nssm stop ClinicTelegramReminders
nssm stop ClinicFrontend
nssm stop ClinicBackend
```

2. Fazer backup local do banco atual:

```cmd
copy C:\clinic-local\backend\db.sqlite3 C:\clinic-local\backup\db.sqlite3.%date:~6,4%%date:~3,2%%date:~0,2%.bak
```

3. Substituir arquivos do projeto (preservar `.env` e `backend\db.sqlite3` do Windows).
4. Executar `scripts\windows\setup.bat` novamente.
5. Subir servicos:

```cmd
nssm start ClinicBackend
nssm start ClinicFrontend
nssm start ClinicTelegramReminders
```

## Manutencao operacional (modo local)

Rotina recomendada:

1. Diario:
- verificar se os 3 servicos estao `SERVICE_RUNNING`.
- abrir `http://localhost:5173` e validar login.

2. Semanal:
- copiar backup de `backend\db.sqlite3` para pasta externa (ou nuvem privada).
- aplicar Windows Update e reiniciar fora do horario de atendimento.

3. Mensal:
- rodar `scripts\windows\setup.bat` para atualizar dependencias locais quando houver nova versao do projeto.
- validar envio de Telegram com um lembrete de teste.

Comandos uteis:

```cmd
nssm status ClinicBackend
nssm status ClinicFrontend
nssm status ClinicTelegramReminders
```

## Acesso remoto para manutencao (AnyDesk)

Para operar como no outro projeto:

1. Instalar AnyDesk no computador da clinica.
2. Configurar acesso desassistido com senha forte.
3. Restringir acesso por lista de dispositivos confiaveis.
4. Ativar 2FA na conta AnyDesk, se disponivel.
5. Documentar o ID AnyDesk da maquina em local seguro da equipe.

Com AnyDesk, voce acessa o proprio Windows local e pode:
- reiniciar servicos NSSM;
- validar frontend/backend;
- aplicar atualizacao via pen drive sem deslocamento.

## Solucao de problemas

| Problema | Causa provavel | Solucao |
|---|---|---|
| `python nao e reconhecido` | Python fora do PATH | Reinstalar Python marcando Add to PATH |
| `node nao e reconhecido` | Node fora do PATH | Reinstalar Node.js |
| Frontend nao abre em `5173` | Servico frontend parado | `nssm start ClinicFrontend` e validar logs |
| Telegram nao envia | `.env` incompleto ou reminders desativados | Ajustar `TELEGRAM_BOT_TOKEN` e `APPOINTMENT_REMINDERS_ENABLED=True` |
| Banco vazio | `db.sqlite3` nao foi preservado | Restaurar backup local do arquivo `backend\db.sqlite3` |
