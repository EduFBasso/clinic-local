# Rotas Backend (modo local)

Referencia enxuta das rotas ativas do backend em modo local-only.

## Base

- API: `/`
- Admin Django: `/admin/`

## Health

- `GET /health`:
  - Liveness simples do backend.
- `GET /health/full`:
  - Readiness com status de dependencias e versao.

## Autenticacao

- `POST /token/`:
  - Login com email + senha.
  - Emite `access` e `refresh` JWT.
  - Superuser nao recebe token para uso no app clinico; uso exclusivo do `/admin`.
- `POST /token/refresh/`:
  - Renova `access` a partir de `refresh`.

## Sessoes de dispositivo

- `GET /sessions/summary`:
  - Resumo da sessao atual + quantidade de sessoes ativas.
- `GET /sessions/active`:
  - Lista sessoes ativas do profissional autenticado.
- `POST /sessions/revoke`:
  - Revoga sessoes por estrategia (`others` ou `all`) ou por `jti`.

## Register

Prefixo: `/register/`

- `GET /register/clients/`
- `POST /register/clients/`
- `GET /register/clients/{id}/`
- `PATCH /register/clients/{id}/`
- `DELETE /register/clients/{id}/`

- `GET /register/professionals/`
- `POST /register/professionals/`
- `GET /register/professionals/{id}/`
- `PATCH /register/professionals/{id}/`
- `DELETE /register/professionals/{id}/`

Observacao:
- Gestao operacional de usuarios/profissionais (incluindo criacao inicial) deve ser feita preferencialmente no Django Admin.

## Agenda

Prefixo: `/agenda/`

- `GET /agenda/appointments/`
- `POST /agenda/appointments/`
- `GET /agenda/appointments/{id}/`
- `PATCH /agenda/appointments/{id}/`
- `DELETE /agenda/appointments/{id}/`
- `POST /agenda/appointments/{id}/finalize/`
- `POST /agenda/appointments/{id}/cancel/`

## Anamnese

Prefixo: `/anamnesis/`

- Endpoints de avaliacao, evolucao e dados clinicos associados ao cliente.

## Inventory

Prefixo: `/inventory/`

- Endpoints de catalogo, estoque, servicos e movimentacoes.

## Reminders

Prefixo: `/reminders/`

- Endpoints de envio e monitoramento de lembretes, quando o recurso estiver habilitado.

## Fora de escopo no modo local

Removidos do backend atual:
- Fluxos TOTP.
- Fluxos WebAuthn/passkeys.
- Login por codigo OTP.
