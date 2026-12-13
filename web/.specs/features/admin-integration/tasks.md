# Tarefas — API e integração do Nortly Admin

Data: 24/10/2026. Estado: rascunho para aprovação. Referências: [SPEC](spec.md), [PLAN](plan.md), [contratos](contracts.md), [impacto no web](web-impact.md).

Nada foi implementado. Os checkboxes são marcados na mesma sessão em que cada tarefa termina.

## Como executar

- **Duas filas.** Tarefas `A` rodam em `nortly-api`, uma por vez: compartilham `prisma/schema.prisma`, e a integração roda em série com Testcontainers. Tarefas `C` e `R` rodam em `nortly-web`, também uma por vez. As duas filas podem andar em paralelo; uma tarefa `C` só começa quando suas dependências `A` estiverem concluídas.
- **Testes no mesmo passo.** Cada tarefa da API traz seus testes (unitário com fakes para use-case e domínio; integração para endpoint, repositório, migração e seed), seguindo o `CLAUDE.md` da API. O Admin não tem suíte automatizada (política do web); o gate é `npm run check:admin` mais conferência no navegador.
- **Gates.** API rápido: `npm run test`. API completo: `npm run check`. Admin: `npm run check:admin`. A contagem de testes nunca diminui entre tarefas.
- **Commits.** Um por tarefa, Conventional Commits em inglês, código sem comentários.
- **Ferramentas.** API: skill `superpowers:test-driven-development`. Cliente: nenhuma MCP necessária; navegador integrado para a verificação. Confirmar antes de executar.
- **Ordem de produção.** Ver [PLAN §8](plan.md#8-ambiente-e-liberação) e [web-impact](web-impact.md): W-01 antes de A23 em produção, W-02 antes da primeira sanção real, A55 só depois da API do Marco 2 no ar, A84 bloqueada até existir `Mailer` real.

## Matriz de testes por camada

| Camada                                             | Teste exigido                                    | Paralelo seguro                  |
| -------------------------------------------------- | ------------------------------------------------ | -------------------------------- |
| Migração e seed (`prisma/`, `src/database/seed-*`) | integração (`schema.int.test.ts` ou específico)  | Não                              |
| Repositório Prisma (`repositories/`)               | integração                                       | Não                              |
| Endpoint (`controllers/`)                          | integração (`*.int.test.ts` com `createTestApp`) | Não                              |
| Use-case, domínio, helper da raiz, rotina          | unitário com fakes                               | Sim (mas a fila da API é serial) |
| Cliente Admin (`admin/src`)                        | nenhum (política do web); gate `check:admin`     | —                                |
| Documentação e verificação                         | nenhum                                           | —                                |

## Marco 1 — Sessão administrativa, auditoria e mentores (P1: INT-01 a INT-06, INT-15, INT-16)

```mermaid
graph LR
  A00
  A01
  A01 --> A02
  A02 --> A03
  A03 --> A04
  A04 --> A05
  A03 --> A06
  A07
  A06 --> A08
  A01 --> A09
  A02 --> A10
  A10 --> A11
  A07 --> A12
  A11 --> A12
  A04 --> A12
  A11 --> A13
  A09 --> A14
  A13 --> A14
  A14 --> A15
  A15 --> A16
  A15 --> A17
  A10 --> A18
  A04 --> A18
  A11 --> A19
  A03 --> A20
  A20 --> A21
  A20 --> A22
  A21 --> A23
  A22 --> A23
  A04 --> A23
  A23 --> A24
  A19 --> A24
  A24 --> A25
  A25 --> A26
  A05 --> A26
  A26 --> A27
  A23 --> A28
  A11 --> A29
  A04 --> A29
  A10 --> A30
  A05 --> A30
  A08 --> A30
  A18 --> A31
  A27 --> A31
  A28 --> A31
  A29 --> A31
  A30 --> A31
  C01
  C01 --> C02
  C02 --> C03
  C03 --> C04
  A13 --> C04
  C04 --> C05
  A12 --> C05
  C05 --> C06
  A14 --> C06
  C06 --> C07
  A16 --> C07
  C07 --> C08
  A17 --> C08
  C04 --> C09
  A24 --> C09
  C09 --> C10
  A27 --> C10
  C04 --> C11
  A29 --> C11
  C08 --> C12
  C10 --> C12
  C11 --> C12
  A31 --> R01
  C12 --> R01
  classDef prev fill:#eee,stroke:#999,color:#555
```

Nós arredondados em cinza são tarefas de marcos anteriores.

### [x] A00: ADR da sessão administrativa e nota no backlog

- **Repositório**: `nortly-api`
- **O quê**: Registrar P01–P06 do PLAN como ADR e anotar no item de cache do `AuthGuard` que o cache não vale para sanções nem para rotas `@Staff`.
- **Onde**: `docs/adr/0005-admin-session-and-audit.md`, `docs/backlog.md`
- **Depende de**: nenhuma
- **Reaproveita**: —
- **Requisito**: INT-03, INT-16
- **Testes**: none
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] ADR descreve sessão opaca, CSRF, TOTP, matriz de capacidades e auditoria
  - [x] Item do backlog cita a restrição e aponta para a ADR
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A01: Variáveis de ambiente e regras do Admin

- **Repositório**: `nortly-api`
- **O quê**: Adicionar `ADMIN_URL`, `ADMIN_ORIGINS`, `ADMIN_COOKIE_PATH`, `ADMIN_GOOGLE_REDIRECT_URI`, `ADMIN_MFA_ENCRYPTION_KEY` e as constantes de prazo (`adminIdleMinutes: 30`, `adminAbsoluteHours: 8`, `adminRecentMfaMinutes: 10`, `adminUndoMinutes: 10`, `caseDueHours: 48`, `inviteValidHours: 48`, `auditRetentionDays: 365`, `evidenceRetentionDays: 30`, `adminMfaMaxFailures: 5`).
- **Onde**: `src/config/env.ts`, `src/config/env.test.ts`, `src/config/product-rules.ts`, `.env.example`
- **Depende de**: nenhuma
- **Reaproveita**: padrão de `AUTH_REFRESH_COOKIE_PATH` e da regra `AUTH_COOKIE_SECURE` em `src/config/env.ts`
- **Requisito**: INT-02, INT-04, D03–D05
- **Testes**: unit
- **Gate**: quick — `npm run test` (nortly-api)
- **Pronto quando**:
  - [x] `parseEnv` falha em `NODE_ENV=production` sem `ADMIN_MFA_ENCRYPTION_KEY` de 64 hex
  - [x] `ADMIN_ORIGINS` vira lista; `ADMIN_COOKIE_PATH` exige `/` inicial
  - [x] `.env.example` com valores locais (`/api/admin`, `http://127.0.0.1:5181`)
  - [x] Testes de env cobrem os casos acima
  - [x] `npm run test` aprovado sem reduzir a contagem de testes

### [x] A02: Migração: equipe e sessão administrativa

- **Repositório**: `nortly-api`
- **O quê**: Criar `StaffMember`, `StaffMfa`, `StaffRecoveryCode`, `StaffSession`, `StaffInvite` e enums conforme PLAN §6.1.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_staff/`, `src/database/schema.int.test.ts`
- **Depende de**: A01
- **Reaproveita**: —
- **Requisito**: INT-02, INT-04, INT-13
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] `npm run db:migrate:dev` gera migração só aditiva
  - [x] `schema.int.test.ts` prova unicidade de `email`, `googleSubject`, `tokenHash`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A03: Migração: auditoria, idempotência e outbox

- **Repositório**: `nortly-api`
- **O quê**: Criar `AuditEvent`, `IdempotencyRecord`, `MailOutbox` e `OutboxStatus` conforme PLAN §6.2.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_audit/`, `src/database/schema.int.test.ts`
- **Depende de**: A02
- **Reaproveita**: —
- **Requisito**: INT-05, D12
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Migração aditiva aplicada no template de teste
  - [x] Teste prova PK composta de `IdempotencyRecord`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A04: Módulo audit: AuditTrail

- **Repositório**: `nortly-api`
- **O quê**: `AuditTrail.record(tx, entry)` e `AuditTrail.list(tx, filter, page)` com repositório Prisma; sem update/delete.
- **Onde**: `src/audit/audit.module.ts`, `src/audit/index.ts`, `src/audit/audit-trail.ts`, `src/audit/interfaces/audit.repository.ts`, `src/audit/repositories/prisma-audit.repository.ts`, `src/audit/audit-trail.test.ts`, `src/audit/audit-trail.int.test.ts`, `test/audit-setup.ts`
- **Depende de**: A03
- **Reaproveita**: receita de módulo e `DatabaseService.transaction`
- **Requisito**: INT-05
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Evento gravado na transação do chamador: rollback do chamador não deixa evento
  - [x] `list` filtra por ator, ação, alvo e período com cursor estável
  - [x] Fake de `AuditTrail` em `test/audit-setup.ts` para os kits
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A05: IdempotencyLedger

- **Repositório**: `nortly-api`
- **O quê**: `run(tx, { memberId, key, scope, payloadHash }, fn)` com `lockFor(tx, 'idem:<member>:<key>')`.
- **Onde**: `src/audit/idempotency-ledger.ts`, `src/audit/interfaces/idempotency.repository.ts`, `src/audit/repositories/prisma-idempotency.repository.ts`, `src/audit/idempotency-ledger.test.ts`, `src/audit/idempotency-ledger.int.test.ts`
- **Depende de**: A04
- **Reaproveita**: `lockFor` de `src/database/advisory-lock.ts`
- **Requisito**: INT-05
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Mesma chave e payload devolvem a resposta guardada sem rodar `fn` de novo
  - [x] Payload diferente gera `409 idempotency_conflict`
  - [x] Duas chamadas simultâneas com a mesma chave rodam `fn` uma vez (teste de integração com `Promise.all`)
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A06: MailOutbox e entrega

- **Repositório**: `nortly-api`
- **O quê**: `MailOutbox.enqueue(tx, message)` e `DeliverMailOutboxUseCase.execute(at)` que envia pendentes pelo `Mailer` fora da transação e marca `sent`/`failed`.
- **Onde**: `src/mail/mail-outbox.ts`, `src/mail/interfaces/mail-outbox.repository.ts`, `src/mail/repositories/prisma-mail-outbox.repository.ts`, `src/mail/use-cases/deliver-mail-outbox.use-case.ts`, `src/mail/use-cases/deliver-mail-outbox.use-case.test.ts`, `src/mail/index.ts`, `src/mail/mail-outbox.int.test.ts`
- **Depende de**: A03
- **Reaproveita**: `Mailer`/`LogMailer` de `src/mail`, padrão pós-commit do `RequestPasswordResetUseCase`
- **Requisito**: INT-05, INT-13, D12
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Falha do `Mailer` marca `failed` com `attempts` e `lastError`; até 5 tentativas
  - [x] Em produção com `LogMailer`, marca `failed` com `lastError: 'no_mail_provider'` (D12)
  - [x] Nada é reenviado depois de `sent`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A07: Autorização OAuth parametrizada por fluxo

- **Repositório**: `nortly-api`
- **O quê**: `begin`/`complete`/`stateCookieOptions` recebem `OAuthFlow { redirectUri, stateCookieName }`; o fluxo do aluno passa o valor atual; exportar porta e token no `index.ts`.
- **Onde**: `src/auth/interfaces/oauth-authorization.ts`, `src/auth/services/oauth-authorization.ts`, `src/auth/services/oauth-authorization.test.ts`, `src/auth/index.ts`
- **Depende de**: nenhuma
- **Reaproveita**: `services/oauth-authorization.ts`
- **Requisito**: INT-02
- **Testes**: unit
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Fluxo do aluno sem mudança de comportamento (testes OAuth existentes passam sem edição de asserção)
  - [x] Fluxo com outro `redirectUri` usa outro cookie de state e outro path
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A08: Rotina mail-outbox

- **Repositório**: `nortly-api`
- **O quê**: Registrar `mail-outbox` (`* * * * *`) chamando `DeliverMailOutboxUseCase`.
- **Onde**: `src/jobs/scheduled-jobs.ts`, `src/jobs/jobs.module.ts`, `src/jobs/scheduled-jobs.test.ts`
- **Depende de**: A06
- **Reaproveita**: registro das rotinas existentes em `scheduled-jobs.ts`
- **Requisito**: INT-05
- **Testes**: unit
- **Gate**: quick — `npm run test` (nortly-api)
- **Pronto quando**:
  - [x] Rotina aparece na lista estática e respeita `JOBS_ENABLED`
  - [x] Teste unitário confere nome, cron e chamada
  - [x] `npm run test` aprovado sem reduzir a contagem de testes

### [x] A09: TOTP e cifra do segredo

- **Repositório**: `nortly-api`
- **O quê**: `generateSecret`, `otpauthUri`, `verifyTotp(secret, code, at, lastUsedStep)` (RFC 6238, ±1 passo) e `AesSecretCipher` (AES-256-GCM).
- **Onde**: `src/staff/domain/totp.ts`, `src/staff/domain/totp.test.ts`, `src/staff/interfaces/secret-cipher.ts`, `src/staff/services/aes-secret-cipher.ts`, `src/staff/services/aes-secret-cipher.test.ts`
- **Depende de**: A01
- **Reaproveita**: `node:crypto`
- **Requisito**: INT-04
- **Testes**: unit
- **Gate**: quick — `npm run test` (nortly-api)
- **Pronto quando**:
  - [x] Vetores SHA1 da RFC 6238 passam
  - [x] Código do passo já usado é recusado
  - [x] Cifra rejeita texto adulterado (tag GCM)
  - [x] `npm run test` aprovado sem reduzir a contagem de testes

### [x] A10: Módulo staff: sessões

- **Repositório**: `nortly-api`
- **O quê**: `StaffSessions.open/findActive/touch/rotate/revoke/revokeAllFor` e `sessionExpiry(session, member, at)`.
- **Onde**: `src/staff/staff.module.ts`, `src/staff/index.ts`, `src/staff/interfaces/staff-session.repository.ts`, `src/staff/interfaces/staff-member.repository.ts`, `src/staff/repositories/prisma-staff-session.repository.ts`, `src/staff/repositories/prisma-staff-member.repository.ts`, `src/staff/domain/session-expiry.ts`, `src/staff/domain/session-expiry.test.ts`, `src/staff/staff-sessions.ts`, `src/staff/staff-sessions.test.ts`, `test/staff-setup.ts`, `src/staff/staff-sessions.int.test.ts`
- **Depende de**: A02
- **Reaproveita**: `hashToken`/`newToken` de `src/common/ids.ts`
- **Requisito**: INT-02, INT-03
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Expira por 30 min sem atividade, 8 h absolutas, revogação ou membro revogado
  - [x] `touch` grava no máximo uma vez por minuto
  - [x] `rotate` troca `tokenHash` e `csrfTokenHash`
  - [x] Kit `staffKit()` em `test/staff-setup.ts`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A11: Decorator @Staff, StaffGuard e capacidades

- **Repositório**: `nortly-api`
- **O quê**: Guard global para rotas `@Staff` (PLAN §4.3); `AuthGuard` ignora essas rotas; helpers `founderAgent`/`reviewerAgent` com sessão ativa.
- **Onde**: `src/common/staff.decorator.ts`, `src/common/staff-principal.ts`, `src/staff/domain/capabilities.ts`, `src/staff/domain/capabilities.test.ts`, `src/staff/guards/staff.guard.ts`, `src/staff/guards/staff.guard.test.ts`, `src/auth/guards/auth.guard.ts`, `src/auth/guards/auth.guard.test.ts`, `src/app.module.ts`, `test/staff.ts`, `src/staff/staff-guard.int.test.ts`
- **Depende de**: A10
- **Reaproveita**: `RolesGuard`, `principal-context.ts`, `test/session.ts`
- **Requisito**: INT-02, INT-03, INT-15, D01
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Rota de teste `@Staff` responde 401 sem cookie, 403 `mfa_required` em `mfa_pending`, 403 `forbidden` para Revisor em capacidade de Fundador
  - [x] Mutação sem `Origin` permitido ou sem `x-admin-csrf` válido dá 403
  - [x] Cookie de aluno não autentica rota `@Staff`; cookie de Admin não autentica rota de aluno
  - [x] Membro revogado com sessão viva recebe 401 na chamada seguinte
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A12: Entrada Google do Admin

- **Repositório**: `nortly-api`
- **O quê**: `GET /admin/auth/google/start` e `/callback`: casa membro por `googleSubject` ou e-mail verificado (primeira vez), abre sessão `mfa_pending`, redireciona para `ADMIN_URL`.
- **Onde**: `src/staff/controllers/admin-auth.controller.ts`, `src/staff/use-cases/start-admin-oauth.use-case.ts`, `src/staff/use-cases/complete-admin-oauth.use-case.ts`, `src/staff/use-cases/complete-admin-oauth.use-case.test.ts`, `src/staff/cookies.ts`, `src/staff/admin-oauth.int.test.ts`
- **Depende de**: A07, A11, A04
- **Reaproveita**: `auth.controller.ts` (start/callback), `cookies.ts` do auth
- **Requisito**: INT-02, D02
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Conta sem vínculo: 302 `/entrar?erro=acesso_negado` e nenhuma sessão criada
  - [x] Membro ativo: cookie `nortly_admin_session` `HttpOnly`, `SameSite=Strict`, path `ADMIN_COOKIE_PATH`
  - [x] Cookies do aluno não são tocados
  - [x] Evento `staff.signed_in` gravado; integração usa porta OAuth falsa
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A13: Sessão atual, logout e CSRF

- **Repositório**: `nortly-api`
- **O quê**: `GET /admin/auth/session` (devolve `AdminSession` com `csrfToken` novo derivado da sessão) e `POST /admin/auth/logout` idempotente.
- **Onde**: `src/staff/controllers/admin-auth.controller.ts`, `src/staff/use-cases/get-admin-session.use-case.ts`, `src/staff/use-cases/admin-logout.use-case.ts`, `src/staff/use-cases/*.test.ts`, `src/staff/dtos/admin-session.dto.ts`, `src/staff/admin-session.int.test.ts`
- **Depende de**: A11
- **Reaproveita**: —
- **Requisito**: INT-01, INT-02
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Sem sessão: 401; com sessão `mfa_pending`: `stage` correto e papel vazio
  - [x] Logout revoga a linha e limpa o cookie mesmo sem sessão válida
  - [x] Requisição sem `x-admin-activity` não avança `lastActivityAt`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A14: Matrícula do TOTP

- **Repositório**: `nortly-api`
- **O quê**: `POST /admin/auth/mfa/enrollment` e `/confirm`: segredo pendente cifrado, confirmação ativa o fator, gera 10 códigos de recuperação e rotaciona a sessão para `active`.
- **Onde**: `src/staff/use-cases/start-mfa-enrollment.use-case.ts`, `src/staff/use-cases/confirm-mfa-enrollment.use-case.ts`, `src/staff/interfaces/staff-mfa.repository.ts`, `src/staff/repositories/prisma-staff-mfa.repository.ts`, `src/staff/use-cases/*.test.ts`, `src/staff/controllers/admin-auth.controller.ts`, `src/staff/admin-mfa-enrollment.int.test.ts`
- **Depende de**: A09, A13
- **Reaproveita**: —
- **Requisito**: INT-04
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Código errado: 422 `mfa_invalid_code`, conta falha
  - [x] Códigos de recuperação aparecem só na resposta e ficam como sha256
  - [x] Token antigo da sessão deixa de valer após confirmar
  - [x] Evento `staff.mfa_enrolled`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A15: Desafio do TOTP

- **Repositório**: `nortly-api`
- **O quê**: `POST /admin/auth/mfa/challenge` com limite de 5 falhas por sessão e bloqueio de reuso de passo.
- **Onde**: `src/staff/use-cases/answer-mfa-challenge.use-case.ts`, `src/staff/use-cases/answer-mfa-challenge.use-case.test.ts`, `src/staff/controllers/admin-auth.controller.ts`, `src/staff/admin-mfa-challenge.int.test.ts`
- **Depende de**: A14
- **Reaproveita**: —
- **Requisito**: INT-04
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] 5ª falha revoga a sessão e responde 401
  - [x] Mesmo código duas vezes: a segunda é recusada
  - [x] Sucesso rotaciona o token e grava `mfaVerifiedAt`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A16: Recuperação e novos códigos

- **Repositório**: `nortly-api`
- **O quê**: `POST /admin/auth/mfa/recovery` (consome um código, revoga outras sessões, exige nova matrícula) e `POST /admin/auth/recovery-codes` (MFA recente).
- **Onde**: `src/staff/use-cases/recover-with-code.use-case.ts`, `src/staff/use-cases/regenerate-recovery-codes.use-case.ts`, `src/staff/use-cases/*.test.ts`, `src/staff/controllers/admin-auth.controller.ts`, `src/staff/admin-mfa-recovery.int.test.ts`
- **Depende de**: A15
- **Reaproveita**: —
- **Requisito**: INT-04
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Código usado não vale de novo
  - [x] Outras sessões do membro recebem 401
  - [x] Regerar invalida os códigos anteriores
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A17: Confirmação recente (step-up)

- **Repositório**: `nortly-api`
- **O quê**: `POST /admin/auth/step-up` renova `mfaVerifiedAt`; opção `recentMfa` do `@Staff` passa a ser exercitada.
- **Onde**: `src/staff/use-cases/step-up.use-case.ts`, `src/staff/use-cases/step-up.use-case.test.ts`, `src/staff/controllers/admin-auth.controller.ts`, `src/staff/admin-step-up.int.test.ts`
- **Depende de**: A15
- **Reaproveita**: —
- **Requisito**: INT-04
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Rota de teste com `recentMfa` dá 403 `recent_mfa_required` após 10 min e passa depois do step-up
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A18: Bootstrap do primeiro Fundador

- **Repositório**: `nortly-api`
- **O quê**: Comando `npm run admin:bootstrap -- --email --name` (compilado: `node dist/database/seed-founder.js`) e `--reset-mfa`.
- **Onde**: `src/database/seed-founder.ts`, `src/database/seed-founder.int.test.ts`, `package.json`, `README.md`
- **Depende de**: A10, A04
- **Reaproveita**: categoria `seed` do lint e `seed-catalog.ts`
- **Requisito**: INT-04
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Segunda execução com o mesmo e-mail não cria nada
  - [x] `--reset-mfa` apaga fator e códigos e revoga sessões
  - [x] Ambos gravam evento com ator nulo
  - [x] Nenhum endpoint HTTP promove membro
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A19: Rotas legadas do Admin protegidas pela sessão nova

- **Repositório**: `nortly-api`
- **O quê**: Trocar `@Roles('admin')` por `@Staff('mentorship.decide')`/`@Staff('trail-proposal.decide')` nas três rotas.
- **Onde**: `src/admin/controllers/admin.controller.ts`, `src/admin/admin.module.ts`, `src/admin/admin.int.test.ts`
- **Depende de**: A11
- **Reaproveita**: —
- **Requisito**: INT-03
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Aluno com `role=admin` recebe 401 nas três rotas
  - [x] Revisor com sessão ativa mantém o comportamento atual (testes existentes migrados para `reviewerAgent`)
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A20: Migração: histórico e versão da mentoria

- **Repositório**: `nortly-api`
- **O quê**: Criar `MentorshipApplication`, `MentorshipDecision`; `Mentorship.version` e `currentApplicationId`; backfill de uma candidatura por linha existente.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_mentorship_history/`, `src/database/schema.int.test.ts`
- **Depende de**: A03
- **Reaproveita**: —
- **Requisito**: INT-06
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Backfill SQL testado: banco com mentorias antes da migração fica com uma candidatura por mentoria e `currentApplicationId` preenchido
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A21: Candidatura grava histórico

- **Repositório**: `nortly-api`
- **O quê**: Cada envio cria `MentorshipApplication`, atualiza a linha atual e incrementa `version`; regra de 7 dias mantida.
- **Onde**: `src/mentorship/use-cases/apply-mentorship.use-case.ts`, `src/mentorship/use-cases/apply-mentorship.use-case.test.ts`, `src/mentorship/interfaces/mentorship.repository.ts`, `src/mentorship/repositories/prisma-mentorship.repository.ts`, `test/mentorship-setup.ts`, `src/mentorship/mentorship.int.test.ts`
- **Depende de**: A20
- **Reaproveita**: —
- **Requisito**: INT-06
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Reenvio após recusa preserva a candidatura anterior
  - [x] Contrato de `POST /mentorship/application` e `GET /mentorship` inalterado (testes existentes passam)
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A22: NotificationKind mentorship

- **Repositório**: `nortly-api`
- **O quê**: Adicionar `mentorship` ao enum (migração `ALTER TYPE ... ADD VALUE`) e ao tipo `NotificationKind`.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_notification_mentorship/`, `src/notifications/interfaces/notification.repository.ts`, `src/notifications/notifier.test.ts`, `src/database/schema.int.test.ts`
- **Depende de**: A20
- **Reaproveita**: —
- **Requisito**: INT-06, D12
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] `Notifier.notify` aceita o kind novo com `preference: null`
  - [x] W-01 registrado como pré-requisito de produção em web-impact
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A23: Decisões de candidatura v2

- **Repositório**: `nortly-api`
- **O quê**: `decideApplication(tx, { userId, decision, reason, checklist, version, actor }, at)` com update condicional por versão, linha de decisão, auditoria e notificação; `undoApplication`; `reviewDeadline` (5 dias úteis, seg–sex, São Paulo).
- **Onde**: `src/mentorship/mentorship-decisions.ts`, `src/mentorship/mentorship-decisions.test.ts`, `src/mentorship/domain/review-deadline.ts`, `src/mentorship/domain/review-deadline.test.ts`, `src/mentorship/interfaces/mentorship-decision.repository.ts`, `src/mentorship/repositories/prisma-mentorship-decision.repository.ts`, `src/mentorship/index.ts`, `src/mentorship/mentorship.module.ts`, `src/mentorship/mentorship-decisions.int.test.ts`
- **Depende de**: A21, A22, A04
- **Reaproveita**: `Notifier.notify` e `MentorshipDecisions` atual
- **Requisito**: INT-05, INT-06, D04
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Versão obsoleta: 409 `stale_version` com `currentVersion`
  - [x] Aprovação sem `linkedinMatches`/`roleConfirmed`: 422
  - [x] Recusa sem motivo: 422
  - [x] Desfazer após 10 min ou com versão mudada: 409
  - [x] Prazo de candidatura enviada sexta 18h cai na sexta seguinte
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A24: GET /admin/mentorships

- **Repositório**: `nortly-api`
- **O quê**: Lista com filtro de status, busca por nome/e-mail, ordenação estável e cursor opaco.
- **Onde**: `src/admin/controllers/admin-mentorships.controller.ts`, `src/admin/use-cases/list-mentorships.use-case.ts`, `src/admin/use-cases/list-mentorships.use-case.test.ts`, `src/admin/dtos/admin-mentorship.dto.ts`, `src/common/cursor.ts`, `src/common/cursor.test.ts`, `src/admin/admin-mentorships.int.test.ts`
- **Depende de**: A23, A19
- **Reaproveita**: —
- **Requisito**: INT-06, INT-14
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Pendentes ordenadas por `dueAt`; demais por `decidedAt` desc
  - [x] Cursor não repete nem pula itens com datas iguais
  - [x] Conta fechada não aparece
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A25: GET /admin/mentorships/:userId

- **Repositório**: `nortly-api`
- **O quê**: Detalhe com candidaturas anteriores, decisões, janela de desfazer e reaplicação.
- **Onde**: `src/admin/controllers/admin-mentorships.controller.ts`, `src/admin/use-cases/get-mentorship.use-case.ts`, `src/admin/use-cases/get-mentorship.use-case.test.ts`, `src/admin/admin-mentorships.int.test.ts`
- **Depende de**: A24
- **Reaproveita**: —
- **Requisito**: INT-06, INT-15
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Resposta sem campos fora do contrato (teste compara chaves)
  - [x] 404 `mentorship_not_found`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A26: POST decisão de candidatura v2

- **Repositório**: `nortly-api`
- **O quê**: Corpo novo com checklist, motivo e versão, sob `Idempotency-Key`.
- **Onde**: `src/admin/controllers/admin-mentorships.controller.ts`, `src/admin/use-cases/decide-mentorship.use-case.ts`, `src/admin/use-cases/decide-mentorship.use-case.test.ts`, `src/admin/dtos/admin-mentorship.dto.ts`, `src/admin/admin-mentorships.int.test.ts`
- **Depende de**: A25, A05
- **Reaproveita**: —
- **Requisito**: INT-05, INT-06
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Duas decisões simultâneas na mesma versão: uma 200, outra 409
  - [x] Mesma chave e corpo: mesma resposta, um evento só
  - [x] Aprovação deixa o selo e o diretório visíveis para o aluno
  - [x] Notificação `mentorship` gravada para o candidato
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A27: POST desfazer decisão de candidatura

- **Repositório**: `nortly-api`
- **O quê**: Compensação ligada à decisão original; volta a `pending` e notifica.
- **Onde**: `src/admin/controllers/admin-mentorships.controller.ts`, `src/admin/use-cases/undo-mentorship-decision.use-case.ts`, `src/admin/use-cases/undo-mentorship-decision.use-case.test.ts`, `src/admin/admin-mentorships.int.test.ts`
- **Depende de**: A26
- **Reaproveita**: —
- **Requisito**: INT-05
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Dentro de 10 min volta a `pending` e grava `mentorship.decision_undone`
  - [x] Com o tempo controlado no banco (decisão retrodatada) responde 409 `undo_expired`
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A28: GET /mentorship com motivo da recusa

- **Repositório**: `nortly-api`
- **O quê**: Campo aditivo `decisionReason` (só em `refused`).
- **Onde**: `src/mentorship/domain/mentorship-state.ts`, `src/mentorship/dtos/mentorship.dto.ts`, `src/mentorship/mentorship.int.test.ts`
- **Depende de**: A23
- **Reaproveita**: —
- **Requisito**: INT-06
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Campo nulo fora de `refused`; demais campos idênticos
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A29: GET /admin/audit

- **Repositório**: `nortly-api`
- **O quê**: Consulta somente leitura de eventos para Fundador.
- **Onde**: `src/admin/controllers/admin-audit.controller.ts`, `src/admin/use-cases/list-audit.use-case.ts`, `src/admin/use-cases/list-audit.use-case.test.ts`, `src/admin/admin-audit.int.test.ts`
- **Depende de**: A11, A04
- **Reaproveita**: —
- **Requisito**: INT-05, INT-13
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Revisor: 403
  - [x] Não existe rota de alteração de evento (teste de PUT/DELETE dá 404)
  - [x] Filtros e cursor funcionam
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A30: Rotina de limpeza de sessões e idempotência

- **Repositório**: `nortly-api`
- **O quê**: Rotina `admin-housekeeping` (`20 3 * * *`): apaga sessões expiradas há mais de 7 dias e registros de idempotência com mais de 24 h.
- **Onde**: `src/staff/use-cases/purge-staff-sessions.use-case.ts`, `src/audit/use-cases/purge-idempotency.use-case.ts`, `src/staff/use-cases/purge-staff-sessions.use-case.test.ts`, `src/audit/use-cases/purge-idempotency.use-case.test.ts`, `src/jobs/scheduled-jobs.ts`, `src/staff/staff-housekeeping.int.test.ts`
- **Depende de**: A10, A05, A08
- **Reaproveita**: —
- **Requisito**: INT-02, INT-05
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Use-cases recebem `at` explícito e apagam só o que passou do prazo
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A31: Documentação da API para o Marco 1

- **Repositório**: `nortly-api`
- **O quê**: Módulos `audit`/`staff`, dependências, env, cookies do Admin, bootstrap e roteiro de teste manual.
- **Onde**: `CLAUDE.md`, `README.md`, `docs/qa/roteiros-de-teste.md`
- **Depende de**: A18, A27, A28, A29, A30
- **Reaproveita**: —
- **Requisito**: INT-16
- **Testes**: none
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] CLAUDE.md lista módulos, dependências e armadilhas novas
  - [x] Roteiro cobre entrada, MFA, decisão, desfazer e revogação
  - [x] `npm run check` aprovado sem reduzir a contagem de testes

### [x] C01: Env e proxy do Admin

- **Repositório**: `nortly-web/admin`
- **O quê**: Schema zod de `VITE_API_URL` (padrão `/api`) e `VITE_API_MOCK`; proxy `/api` → `http://127.0.0.1:3333` removendo o prefixo.
- **Onde**: `admin/src/shared/lib/env.ts`, `admin/vite.config.ts`, `admin/src/app/main.tsx`
- **Depende de**: nenhuma
- **Reaproveita**: `src/shared/lib/env.ts` e proxy do `vite.config.ts` do aluno
- **Requisito**: INT-01
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] `main.tsx` lê o env pelo schema
  - [x] `npm run dev:admin` com a API local alcança `/api/health`
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C02: Transporte HTTP real

- **Repositório**: `nortly-web/admin`
- **O quê**: `baseURL` da API, headers `x-admin-csrf`, `x-admin-activity` (exceto polling) e `Idempotency-Key`; `x-admin-scenario` só com mock; 401 dispara `nortly-admin-session-expired`.
- **Onde**: `admin/src/shared/lib/http.ts`, `admin/src/shared/lib/idempotency.ts`
- **Depende de**: C01
- **Reaproveita**: `src/shared/lib/http.ts` do aluno e `api-error.ts`
- **Requisito**: INT-01
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Retry de mutação reutiliza a mesma chave
  - [x] Nenhum header de cenário com mock desligado
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C03: Disponibilidade por área

- **Repositório**: `nortly-web/admin`
- **O quê**: Roteador monta com mock desligado; áreas não integradas mostram "Indisponível"; `/` vai para a primeira área integrada.
- **Onde**: `admin/src/shared/lib/integrations.ts`, `admin/src/app/main.tsx`, `admin/src/features/shell/components/admin-guard.tsx`, `admin/src/features/shell/components/admin-navigation.tsx`
- **Depende de**: C02
- **Reaproveita**: —
- **Requisito**: INT-16
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Com mock desligado, só Mentores e Registro ficam ativos no Marco 1
  - [x] Banner Demo e seletor de cenário só com mock
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C04: Sessão real no cliente

- **Repositório**: `nortly-web/admin`
- **O quê**: `AdminSession` do contrato; consulta habilitada também sem mock; logout e expiração fazem `queryClient.clear()`; CSRF guardado em memória.
- **Onde**: `admin/src/features/auth/schemas/session.schema.ts`, `admin/src/features/auth/services/auth.service.ts`, `admin/src/features/auth/hooks/admin-session-provider.tsx`
- **Depende de**: C03, A13
- **Reaproveita**: —
- **Requisito**: INT-01, INT-02
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Falha de logout ainda limpa cache e sessão
  - [x] Polling da sessão não manda `x-admin-activity`
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C05: Entrada com Google

- **Repositório**: `nortly-web/admin`
- **O quê**: Botão redireciona para `/api/admin/auth/google/start`; mensagens para `erro=acesso_negado|convite_invalido|convite_email`; remove seletor de papel e e-mail fixo.
- **Onde**: `admin/src/features/auth/pages/login-page.tsx`, `admin/src/features/auth/hooks/use-login.ts`, `admin/src/features/auth/i18n/pt-br.ts`
- **Depende de**: C04, A12
- **Reaproveita**: —
- **Requisito**: INT-02
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Conta sem vínculo mostra a mensagem de acesso negado no navegador
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C06: Matrícula do segundo fator

- **Repositório**: `nortly-web/admin`
- **O quê**: QR da `otpauthUri` (lib `qrcode`), confirmação do código e exibição única dos códigos de recuperação.
- **Onde**: `admin/src/features/auth/pages/mfa-enrollment-page.tsx`, `admin/src/features/auth/components/recovery-codes.tsx`, `admin/src/features/auth/services/mfa.service.ts`, `package.json`
- **Depende de**: C05, A14
- **Reaproveita**: —
- **Requisito**: INT-04
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Códigos somem ao sair da tela e não ficam em storage
  - [ ] Código errado mostra erro e mantém o campo
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C07: Desafio e recuperação

- **Repositório**: `nortly-web/admin`
- **O quê**: Desafio TOTP, entrada por código de recuperação e retorno à entrada após bloqueio.
- **Onde**: `admin/src/features/auth/pages/mfa-challenge-page.tsx`, `admin/src/features/auth/services/mfa.service.ts`
- **Depende de**: C06, A16
- **Reaproveita**: —
- **Requisito**: INT-04
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] 5 falhas levam de volta à entrada com mensagem
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C08: Diálogo de confirmação recente

- **Repositório**: `nortly-web/admin`
- **O quê**: Ao receber 403 `recent_mfa_required`, pede o código, faz step-up e repete a ação com a mesma `Idempotency-Key`.
- **Onde**: `admin/src/features/auth/components/step-up-dialog.tsx`, `admin/src/features/auth/hooks/use-step-up.ts`
- **Depende de**: C07, A17
- **Reaproveita**: —
- **Requisito**: INT-04
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Fluxo exercitado numa ação crítica (regerar códigos) no navegador
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C09: Lista de mentores real

- **Repositório**: `nortly-web/admin`
- **O quê**: Filtros e busca no servidor, paginação por cursor, campos do contrato (sem empresa/experiência).
- **Onde**: `admin/src/features/mentors/schemas/*.ts`, `admin/src/features/mentors/services/mentors.service.ts`, `admin/src/features/mentors/hooks/use-mentors.ts`, `admin/src/features/mentors/pages/mentors-page.tsx`
- **Depende de**: C04, A24
- **Reaproveita**: —
- **Requisito**: INT-06, INT-14
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Query key inclui filtros
  - [x] Lista vazia e erro com estados próprios
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C10: Detalhe e decisão de mentor

- **Repositório**: `nortly-web/admin`
- **O quê**: Checklist novo (LinkedIn, cargo, motivação), motivo, confirmação, desfazer e tratamento distinto de 403/409/422.
- **Onde**: `admin/src/features/mentors/pages/mentor-detail-page.tsx`, `admin/src/features/mentors/components/*.tsx`, `admin/src/features/mentors/hooks/use-mentor-decision.ts`
- **Depende de**: C09, A27
- **Reaproveita**: —
- **Requisito**: INT-05, INT-06
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] 409 mostra o estado atual e preserva o texto digitado
  - [x] Sucesso só aparece após 200
  - [x] Desfazer some quando `undo` expira
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C11: Registro de auditoria

- **Repositório**: `nortly-web/admin`
- **O quê**: Aba de registro com filtros e cursor; o restante da tela de equipe fica indisponível até o Marco 4.
- **Onde**: `admin/src/features/team/services/audit.service.ts`, `admin/src/features/team/schemas/audit.schema.ts`, `admin/src/features/team/pages/team-page.tsx`
- **Depende de**: C04, A29
- **Reaproveita**: —
- **Requisito**: INT-05
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Revisor não vê o item de navegação; acesso direto mostra "Sem permissão"
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C12: Mocks do Marco 1 nos contratos novos

- **Repositório**: `nortly-web/admin`
- **O quê**: Handlers de sessão, MFA, mentores e auditoria no formato de `contracts.md`.
- **Onde**: `admin/src/mocks/auth.handlers.ts`, `admin/src/mocks/content.handlers.ts`, `admin/src/mocks/control.handlers.ts`, `admin/src/mocks/*-fixtures/`
- **Depende de**: C08, C10, C11
- **Reaproveita**: —
- **Requisito**: INT-01
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] `npm run build:admin:mock` e navegação de preview funcionam com os schemas novos
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [ ] R01: Verificação do Marco 1

- **Repositório**: `nortly-web/admin`
- **O quê**: Navegação real com mock desligado: Fundador e Revisor, Google, matrícula, desafio, decisão, conflito, desfazer, revogação e logout sem afetar o aluno.
- **Onde**: `.specs/features/admin-integration/validation-m1.md`
- **Depende de**: A31, C12
- **Reaproveita**: —
- **Requisito**: INT-01–06, INT-15, INT-16
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] `npm run check` (API), `npm run check:all` (web) aprovados
  - [ ] Roteiro executado e registrado com resultado de cada passo
  - [ ] `npm run check:admin` aprovado sem reduzir a contagem de testes

## Marco 2 — Propostas de trilha e editor (INT-07, INT-08)

```mermaid
graph LR
  A05([A05]):::prev
  A11([A11]):::prev
  A22([A22]):::prev
  A23([A23]):::prev
  C12([C12]):::prev
  A22 --> A32
  A32 --> A33
  A23 --> A33
  A33 --> A34
  A34 --> A35
  A35 --> A36
  A05 --> A36
  A36 --> A37
  A33 --> A38
  A32 --> A39
  A39 --> A40
  A40 --> A41
  A41 --> A42
  A42 --> A43
  A41 --> A44
  A39 --> A45
  A45 --> A46
  A41 --> A46
  A41 --> A47
  A11 --> A47
  A47 --> A48
  A05 --> A48
  A46 --> A49
  A48 --> A49
  A49 --> A50
  A50 --> A51
  A51 --> A52
  A45 --> A52
  A52 --> A53
  A52 --> A54
  A36 --> A54
  A53 --> A55
  A43 --> A55
  A44 --> A55
  C12 --> C13
  A37 --> C13
  C12 --> C14
  A47 --> C14
  C14 --> C15
  C15 --> C16
  A50 --> C16
  C16 --> C17
  A53 --> C17
  C13 --> C18
  C17 --> C18
  A55 --> R02
  A54 --> R02
  A38 --> R02
  C18 --> R02
  classDef prev fill:#eee,stroke:#999,color:#555
```

Nós arredondados em cinza são tarefas de marcos anteriores.

### [~] A32: Migração: versão e decisões de proposta

- **Repositório**: `nortly-api`
- **O quê**: `MentorTrail.version` e `MentorTrailDecision` com `message`.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_mentor_trail_decisions/`, `src/database/schema.int.test.ts`
- **Depende de**: A22
- **Reaproveita**: —
- **Requisito**: INT-07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Migração aditiva aplicada; propostas existentes ficam com `version = 1`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A33: Decisões de proposta v2

- **Repositório**: `nortly-api`
- **O quê**: `decideTrail` com versão, mensagem obrigatória em `adjust`/`refused`, auditoria, notificação e `undoTrail`.
- **Onde**: `src/mentorship/mentorship-decisions.ts`, `src/mentorship/mentorship-decisions.test.ts`, `src/mentorship/interfaces/mentor-trail-decision.repository.ts`, `src/mentorship/repositories/prisma-mentor-trail-decision.repository.ts`, `src/mentorship/mentor-trail-decisions.int.test.ts`
- **Depende de**: A32, A23
- **Reaproveita**: —
- **Requisito**: INT-05, INT-07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] 409 `stale_version` e `not_in_review`
  - [ ] Reenvio do mentor após `adjust` cria nova proposta sem apagar a anterior
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A34: GET /admin/mentor-trails

- **Repositório**: `nortly-api`
- **O quê**: Lista com filtros por status, mentor e carreira e cursor.
- **Onde**: `src/admin/controllers/admin-mentor-trails.controller.ts`, `src/admin/use-cases/list-mentor-trails.use-case.ts`, `src/admin/use-cases/list-mentor-trails.use-case.test.ts`, `src/admin/dtos/admin-mentor-trail.dto.ts`, `src/admin/admin-mentor-trails.int.test.ts`
- **Depende de**: A33
- **Reaproveita**: `src/common/cursor.ts`
- **Requisito**: INT-07, INT-14
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Mentor com conta fechada não aparece
  - [x] Ordem estável
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A35: GET /admin/mentor-trails/:trailId

- **Repositório**: `nortly-api`
- **O quê**: Detalhe com propostas anteriores do mesmo mentor e carreira, decisões e `draftId`.
- **Onde**: `src/admin/controllers/admin-mentor-trails.controller.ts`, `src/admin/use-cases/get-mentor-trail.use-case.ts`, `src/admin/use-cases/get-mentor-trail.use-case.test.ts`, `src/admin/admin-mentor-trails.int.test.ts`
- **Depende de**: A34
- **Reaproveita**: —
- **Requisito**: INT-07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] 404 `trail_not_found`
  - [ ] Chaves da resposta iguais ao contrato
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A36: POST decisão de proposta v2

- **Repositório**: `nortly-api`
- **O quê**: Corpo com mensagem e versão, sob idempotência; rota legada passa a usar o mesmo use-case.
- **Onde**: `src/admin/controllers/admin-mentor-trails.controller.ts`, `src/admin/use-cases/decide-mentor-trail.use-case.ts`, `src/admin/use-cases/decide-mentor-trail.use-case.test.ts`, `src/admin/admin-mentor-trails.int.test.ts`
- **Depende de**: A35, A05
- **Reaproveita**: —
- **Requisito**: INT-05, INT-07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Concorrência: uma 200, outra 409
  - [ ] Aprovação não muda o catálogo do aluno (teste lê `GET /trail` antes e depois)
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A37: POST desfazer decisão de proposta

- **Repositório**: `nortly-api`
- **O quê**: Volta a `review` dentro de 10 min, se o mentor não reenviou nem houve conversão.
- **Onde**: `src/admin/controllers/admin-mentor-trails.controller.ts`, `src/admin/use-cases/undo-mentor-trail-decision.use-case.ts`, `src/admin/use-cases/undo-mentor-trail-decision.use-case.test.ts`, `src/admin/admin-mentor-trails.int.test.ts`
- **Depende de**: A36
- **Reaproveita**: —
- **Requisito**: INT-05, INT-07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Após conversão em rascunho: 409 `undo_not_applicable`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A38: GET /mentorship/trail com mensagem

- **Repositório**: `nortly-api`
- **O quê**: Campo aditivo `decisionMessage`.
- **Onde**: `src/mentorship/dtos/mentorship.dto.ts`, `src/mentorship/use-cases/get-mentor-trail.use-case.ts`, `src/mentorship/mentorship.int.test.ts`
- **Depende de**: A33
- **Reaproveita**: —
- **Requisito**: INT-07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Nulo em `review`/`approved`; preenchido em `adjust`/`refused`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A39: Migração de expansão: revisões do catálogo

- **Repositório**: `nortly-api`
- **O quê**: `CatalogRevision`, `CatalogDraft`, `Career.currentRevisionId`, `Stage.revisionId`, `TrailEnrollment.revisionId` (nulos) e backfill da revisão 1. Também troca o unique `(careerId, index)` por `(revisionId, index)` (mais um índice comum em `(careerId, index)`): sem isso a publicação (A52) não consegue gravar a segunda revisão com os mesmos índices de etapa. A contração (A55) fica só com o `NOT NULL`.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_catalog_revisions/`, `src/database/catalog-revisions.int.test.ts`
- **Depende de**: A32
- **Reaproveita**: —
- **Requisito**: INT-08, INT-16, D07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Banco com catálogo e matrículas antes da migração fica com revisão 1 por carreira com etapas e todas as matrículas apontando para ela
  - [ ] Nenhuma linha de `Stage`/`Task`/`TaskAttempt` alterada além de `revisionId`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A40: Seeds e catálogo de teste com revisão

- **Repositório**: `nortly-api`
- **O quê**: Seed e `seedTestCatalog` gravam a revisão 1 e ligam etapas e carreira.
- **Onde**: `src/database/seed-content.ts`, `src/database/seed-content.int.test.ts`, `test/catalog.ts`, `test/catalog-data.ts`
- **Depende de**: A39
- **Reaproveita**: —
- **Requisito**: INT-08, INT-16
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] `db:seed:catalog` repetido continua idempotente
  - [ ] Todos os `*.int.test.ts` existentes passam
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A41: ContentRepository por revisão

- **Repositório**: `nortly-api`
- **O quê**: `findCareer(tx, careerId, { revisionId? })` (padrão: vigente), `findRevision`, `listRevisions`; `listCareers` usa a vigente.
- **Onde**: `src/content/interfaces/content.repository.ts`, `src/content/repositories/prisma-content.repository.ts`, `src/content/content.int.test.ts`, `src/content/index.ts`
- **Depende de**: A40
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Duas revisões publicadas: cada consulta devolve só as etapas da revisão pedida
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A42: Trilha presa à revisão da matrícula

- **Repositório**: `nortly-api`
- **O quê**: `Trails.load` usa `enrollment.revisionId`; conclusão deixa de exigir `career.published`.
- **Onde**: `src/trail/trails.ts`, `src/trail/interfaces/enrollment.repository.ts`, `src/trail/repositories/prisma-enrollment.repository.ts`, `src/trail/use-cases/get-trail-completion.use-case.ts`, `src/trail/trails.test.ts`, `src/trail/trail-revision.int.test.ts`
- **Depende de**: A41
- **Reaproveita**: —
- **Requisito**: INT-08, D07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Aluno matriculado na revisão 1 continua vendo a revisão 1 após publicar a 2
  - [ ] Tentativas, XP e streak antigos intactos
  - [x] Despublicar não impede concluir
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A43: Onboarding matricula na revisão vigente

- **Repositório**: `nortly-api`
- **O quê**: `enroll` grava `currentRevisionId`; carreira sem revisão vigente é indisponível.
- **Onde**: `src/onboarding/onboarding-writer.ts`, `src/onboarding/onboarding-writer.test.ts`, `src/onboarding/onboarding.int.test.ts`
- **Depende de**: A42
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Matrícula nova após publicar a revisão 2 aponta para a 2
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A44: Diretório de mentores na revisão vigente

- **Repositório**: `nortly-api`
- **O quê**: Recomendações contadas só da revisão vigente.
- **Onde**: `src/community/repositories/prisma-mentor-directory.repository.ts`, `src/community/mentor-views.int.test.ts`
- **Depende de**: A41
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Publicar revisão nova não duplica recomendações no diretório
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A45: Documento do rascunho e regras de publicação

- **Repositório**: `nortly-api`
- **O quê**: Schema zod tolerante para salvar e `publishIssues(doc)` com as regras do PLAN §6.4.
- **Onde**: `src/content/dtos/career-draft.dto.ts`, `src/content/domain/publishable.ts`, `src/content/domain/publishable.test.ts`
- **Depende de**: A39
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: unit
- **Gate**: quick — `npm run test` (nortly-api)
- **Pronto quando**:
  - [x] Cada regra tem caso aprovado e recusado com `path` correto
  - [x] Seed atual convertido em documento não tem pendências
  - [x] `npm run test` aprovado sem reduzir a contagem de testes

### [x] A46: Documento a partir de uma revisão

- **Repositório**: `nortly-api`
- **O quê**: Converte revisão em `CareerDraftDocument` preservando todos os campos e `originId`.
- **Onde**: `src/content/domain/revision-to-draft.ts`, `src/content/domain/revision-to-draft.test.ts`, `src/content/catalog-drafts.ts`
- **Depende de**: A45, A41
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: unit
- **Gate**: quick — `npm run test` (nortly-api)
- **Pronto quando**:
  - [x] Ida e volta (revisão → documento → materialização) mantém os mesmos textos, XP, perguntas e materiais
  - [x] `npm run test` aprovado sem reduzir a contagem de testes

### [~] A47: GET carreiras e detalhe (catálogo)

- **Repositório**: `nortly-api`
- **O quê**: Lista e detalhe com revisões, rascunhos abertos e contagem de matrículas por revisão.
- **Onde**: `src/admin/controllers/admin-catalog.controller.ts`, `src/admin/use-cases/list-catalog-careers.use-case.ts`, `src/admin/use-cases/get-catalog-career.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-catalog.int.test.ts`
- **Depende de**: A41, A11
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Revisor: 403
  - [ ] Contagem por revisão bate com as matrículas gravadas
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A48: POST nova carreira

- **Repositório**: `nortly-api`
- **O quê**: Cria carreira não publicada (próxima `position`) e rascunho vazio.
- **Onde**: `src/admin/controllers/admin-catalog.controller.ts`, `src/admin/use-cases/create-career.use-case.ts`, `src/admin/use-cases/create-career.use-case.test.ts`, `src/content/catalog-drafts.ts`, `src/admin/admin-catalog.int.test.ts`
- **Depende de**: A47, A05
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Carreira nova aparece no onboarding como indisponível e aceita lista de espera
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A49: POST rascunho (criar ou restaurar)

- **Repositório**: `nortly-api`
- **O quê**: Rascunho a partir da revisão vigente ou de `fromRevisionId`.
- **Onde**: `src/admin/controllers/admin-catalog.controller.ts`, `src/admin/use-cases/create-draft.use-case.ts`, `src/admin/use-cases/create-draft.use-case.test.ts`, `src/admin/admin-catalog.int.test.ts`
- **Depende de**: A46, A48
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Restaurar não altera matrículas
  - [ ] Evento `catalog.draft_created` com a revisão de origem
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A50: GET, PUT e DELETE de rascunho

- **Repositório**: `nortly-api`
- **O quê**: Salvar com versão e devolver `issues`; descarte lógico.
- **Onde**: `src/admin/controllers/admin-catalog.controller.ts`, `src/admin/use-cases/get-draft.use-case.ts`, `src/admin/use-cases/save-draft.use-case.ts`, `src/admin/use-cases/discard-draft.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-catalog.int.test.ts`
- **Depende de**: A49
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Conteúdo incompleto salva e lista pendências
  - [x] Versão obsoleta: 409
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A51: Prévia do rascunho

- **Repositório**: `nortly-api`
- **O quê**: Projeção somente leitura do documento.
- **Onde**: `src/admin/controllers/admin-catalog.controller.ts`, `src/admin/use-cases/preview-draft.use-case.ts`, `src/admin/use-cases/preview-draft.use-case.test.ts`, `src/admin/admin-catalog.int.test.ts`
- **Depende de**: A50
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Nenhuma linha em `TaskAttempt`, `XpEvent` ou `StudyActivity` após chamar a prévia
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A52: Publicar rascunho

- **Repositório**: `nortly-api`
- **O quê**: Materializa o documento em linhas novas com `revisionId` novo, troca `currentRevisionId` e marca a anterior `superseded` numa transação.
- **Onde**: `src/content/catalog-publisher.ts`, `src/content/catalog-publisher.test.ts`, `src/content/repositories/prisma-catalog-writer.repository.ts`, `src/admin/controllers/admin-catalog.controller.ts`, `src/admin/use-cases/publish-draft.use-case.ts`, `src/admin/admin-catalog-publish.int.test.ts`
- **Depende de**: A51, A45
- **Reaproveita**: —
- **Requisito**: INT-08, D07
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Falha no meio (forçada) mantém a revisão anterior vigente
  - [ ] Linhas da revisão antiga ficam idênticas (comparação antes/depois)
  - [x] Rascunho com pendência: 422 `draft_not_publishable`
  - [x] Evento `catalog.published`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A53: Despublicar e republicar carreira

- **Repositório**: `nortly-api`
- **O quê**: Liga e desliga `Career.published` com motivo e auditoria.
- **Onde**: `src/admin/controllers/admin-catalog.controller.ts`, `src/admin/use-cases/unpublish-career.use-case.ts`, `src/admin/use-cases/republish-career.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-catalog.int.test.ts`
- **Depende de**: A52
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Despublicada: onboarding recusa matrícula, aluno matriculado segue estudando
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A54: Converter proposta aprovada em rascunho

- **Repositório**: `nortly-api`
- **O quê**: Cria rascunho ligado à proposta uma única vez, copiando só nome das etapas para `title` sobre a revisão vigente da carreira.
- **Onde**: `src/admin/controllers/admin-mentor-trails.controller.ts`, `src/admin/use-cases/convert-mentor-trail.use-case.ts`, `src/admin/use-cases/convert-mentor-trail.use-case.test.ts`, `src/admin/admin-mentor-trails.int.test.ts`
- **Depende de**: A52, A36
- **Reaproveita**: —
- **Requisito**: INT-07, D08
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Segunda conversão: 409 `already_converted`
  - [x] Nenhuma tarefa ou pergunta inventada
  - [x] Proposta não aprovada: 409
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A55: Migração de contração do catálogo

- **Repositório**: `nortly-api`
- **O quê**: `revisionId` obrigatório em `Stage` e `TrailEnrollment`. O unique `(revisionId, index)` e a remoção do unique `(careerId, index)` já entraram na expansão (A39). A migração `catalog_revisions_contract` está escrita e aplicada só no banco local; em produção ela só pode rodar depois que a API do Marco 2 estiver no ar (roteiro de liberação: expansão, API, Admin, contração). Anotado também no `CLAUDE.md` do nortly-api.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_catalog_revisions_contract/`, `src/database/catalog-revisions.int.test.ts`
- **Depende de**: A53, A43, A44
- **Reaproveita**: —
- **Requisito**: INT-16
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Aplicada só depois da API do Marco 2 em produção (anotado no roteiro de liberação)
  - [ ] Suíte completa passa
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [x] C13: Propostas de trilha

- **Repositório**: `nortly-web/admin`
- **O quê**: Lista, detalhe, decisão com mensagem e desfazer nos contratos novos.
- **Onde**: `admin/src/features/trails/services/proposals.service.ts`, `admin/src/features/trails/schemas/proposal.schema.ts`, `admin/src/features/trails/pages/trail-review-page.tsx`, `admin/src/features/trails/hooks/use-proposal-decision.ts`
- **Depende de**: C12, A37
- **Reaproveita**: —
- **Requisito**: INT-07
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Proposta aprovada não aparece como publicada
  - [x] 409 preserva a mensagem digitada
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C14: Catálogo: carreiras e revisões

- **Repositório**: `nortly-web/admin`
- **O quê**: Lista de carreiras oficiais com revisões, rascunhos e matrículas por revisão.
- **Onde**: `admin/src/features/trails/services/catalog.service.ts`, `admin/src/features/trails/schemas/catalog.schema.ts`, `admin/src/features/trails/pages/trails-page.tsx`
- **Depende de**: C12, A47
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Revisor não vê carreiras oficiais nem o botão de nova carreira
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C15: Editor: modelo do documento

- **Repositório**: `nortly-web/admin`
- **O quê**: Editor com 3 perguntas por tarefa, explicação, leitura, tópico, headline, durações, materiais, certificações e recomendação.
- **Onde**: `admin/src/features/trails/schemas/draft.schema.ts`, `admin/src/features/trails/components/editor/*.tsx`, `admin/src/features/trails/domain/publish-issues.ts`
- **Depende de**: C14
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Campos do documento carregado voltam iguais ao salvar sem edição
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C16: Editor: salvar, versão e pendências

- **Repositório**: `nortly-web/admin`
- **O quê**: Salvar com versão, mostrar `issues` do servidor e reconciliar após 409 mantendo a edição em memória.
- **Onde**: `admin/src/features/trails/hooks/use-draft.ts`, `admin/src/features/trails/pages/trail-editor-page.tsx`
- **Depende de**: C15, A50
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Nada do rascunho vai para `localStorage`/`sessionStorage`
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C17: Prévia, publicação e restauração

- **Repositório**: `nortly-web/admin`
- **O quê**: Prévia somente leitura, publicar com confirmação, despublicar com motivo e restaurar revisão em rascunho.
- **Onde**: `admin/src/features/trails/components/editor/preview-panel.tsx`, `admin/src/features/trails/components/publish-dialog.tsx`, `admin/src/features/trails/components/revisions-panel.tsx`
- **Depende de**: C16, A53
- **Reaproveita**: —
- **Requisito**: INT-08
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Publicar com pendência mostra a lista e não fecha o diálogo
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C18: Mocks do Marco 2

- **Repositório**: `nortly-web/admin`
- **O quê**: Handlers de propostas e catálogo nos contratos novos.
- **Onde**: `admin/src/mocks/content.handlers.ts`, `admin/src/mocks/content-fixtures/`
- **Depende de**: C13, C17
- **Reaproveita**: —
- **Requisito**: INT-01
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Preview mock navega propostas e editor
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [ ] R02: Verificação do Marco 2

- **Repositório**: `nortly-web/admin`
- **O quê**: Navegação real: decidir proposta, converter, editar, publicar revisão 2 e provar no web do aluno que a matrícula antiga segue na revisão 1 e a nova entra na 2.
- **Onde**: `.specs/features/admin-integration/validation-m2.md`
- **Depende de**: A55, A54, A38, C18
- **Reaproveita**: —
- **Requisito**: INT-07, INT-08
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Gates das duas pontas aprovados
  - [ ] Regressão do fluxo de tarefa do aluno registrada
  - [ ] `npm run check:admin` aprovado sem reduzir a contagem de testes

## Marco 3 — Denúncias e contas (INT-09, INT-10)

```mermaid
graph LR
  A05([A05]):::prev
  A11([A11]):::prev
  A17([A17]):::prev
  A30([A30]):::prev
  C08([C08]):::prev
  C12([C12]):::prev
  A39([A39]):::prev
  A39 --> A56
  A56 --> A57
  A56 --> A58
  A58 --> A59
  A58 --> A60
  A56 --> A61
  A56 --> A62
  A57 --> A63
  A63 --> A64
  A65
  A65 --> A66
  A58 --> A66
  A58 --> A67
  A11 --> A67
  A67 --> A68
  A68 --> A69
  A61 --> A69
  A62 --> A69
  A63 --> A69
  A05 --> A69
  A69 --> A70
  A58 --> A71
  A30 --> A71
  A63 --> A72
  A11 --> A72
  A72 --> A73
  A73 --> A74
  A05 --> A74
  A74 --> A75
  A17 --> A75
  A75 --> A76
  A66 --> A76
  C12 --> C19
  A68 --> C19
  C19 --> C20
  A70 --> C20
  C12 --> C21
  A73 --> C21
  C21 --> C22
  A76 --> C22
  C08 --> C22
  C20 --> C23
  C22 --> C23
  A64 --> R03
  A71 --> R03
  A76 --> R03
  C23 --> R03
  classDef prev fill:#eee,stroke:#999,color:#555
```

Nós arredondados em cinza são tarefas de marcos anteriores.

### [~] A56: Migração: casos de moderação e remoções

- **Repositório**: `nortly-api`
- **O quê**: `ModerationCase`, `ModerationCaseDecision`, índice parcial de caso aberto, `Reply.removedAt`, `StageRecommendation.hiddenAt`, `StudyRoom.removedAt`.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_moderation_cases/`, `src/database/schema.int.test.ts`
- **Depende de**: A39
- **Reaproveita**: —
- **Requisito**: INT-09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Segundo caso aberto para o mesmo alvo viola o índice; caso resolvido não
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A57: Migração: sanções de conta

- **Repositório**: `nortly-api`
- **O quê**: `AccountSanction`, `SanctionKind` e `User.adminVersion`.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_account_sanctions/`, `src/database/schema.int.test.ts`
- **Depende de**: A56
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Migração aditiva aplicada
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A58: Módulo moderation: casos

- **Repositório**: `nortly-api`
- **O quê**: `open(tx, { target, authorId, reason, evidence }, at)` agrupa no caso aberto, `forgetAuthor`, `purgeEvidence`, `list`, `find`, `decide` com versão.
- **Onde**: `src/moderation/moderation.module.ts`, `src/moderation/index.ts`, `src/moderation/moderation-cases.ts`, `src/moderation/interfaces/moderation-case.repository.ts`, `src/moderation/repositories/prisma-moderation-case.repository.ts`, `src/moderation/moderation-cases.test.ts`, `src/moderation/moderation-cases.int.test.ts`, `test/moderation-setup.ts`
- **Depende de**: A56
- **Reaproveita**: `lockFor`
- **Requisito**: INT-09, D11
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Três denúncias do mesmo alvo: um caso com `reportCount = 3` e prazo da primeira
  - [x] Duas aberturas simultâneas: um caso (teste de integração)
  - [x] `forgetAuthor` apaga `evidence` e `authorId`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A59: Denúncia da comunidade abre caso

- **Repositório**: `nortly-api`
- **O quê**: Após `insertIfAbsent`, abre ou soma no caso com evidência (trecho de até 1000 caracteres).
- **Onde**: `src/community/use-cases/report-content.use-case.ts`, `src/community/use-cases/report-content.use-case.test.ts`, `src/community/community.module.ts`, `src/community/moderation.int.test.ts`
- **Depende de**: A58
- **Reaproveita**: —
- **Requisito**: INT-09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Mesmo denunciante duas vezes não soma de novo
  - [x] Resposta de `POST /community/reports` inalterada
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A60: Denúncia de recomendação abre caso

- **Repositório**: `nortly-api`
- **O quê**: Aceita `{ reason? }` opcional (padrão `other`) e abre caso `recommendation`.
- **Onde**: `src/trail/use-cases/report-recommendation.use-case.ts`, `src/trail/use-cases/report-recommendation.use-case.test.ts`, `src/trail/controllers/stage.controller.ts`, `src/trail/dtos/trail.dto.ts`, `src/trail/trail.module.ts`, `src/trail/stage.int.test.ts`
- **Depende de**: A58
- **Reaproveita**: —
- **Requisito**: INT-09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Chamada sem corpo continua respondendo `{ ok: true }`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A61: Remoção de conteúdo da comunidade

- **Repositório**: `nortly-api`
- **O quê**: `ContentRemoval.remove(tx, target, at)` e `restore(tx, target)` para post, resposta e sala; filtros de `removedAt` nas listagens.
- **Onde**: `src/community/content-removal.ts`, `src/community/content-removal.test.ts`, `src/community/repositories/prisma-reply.repository.ts`, `src/community/repositories/prisma-room.repository.ts`, `src/rooms/repositories/prisma-room.repository.ts`, `src/community/index.ts`, `src/community/content-removal.int.test.ts`
- **Depende de**: A56
- **Reaproveita**: —
- **Requisito**: INT-09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Resposta removida some da lista do post para todos
  - [x] Sala removida some de `GET /community/rooms`
  - [x] `restore` não ressuscita post com `text` vazio (expurgado)
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A62: Ocultar recomendação

- **Repositório**: `nortly-api`
- **O quê**: `RecommendationModeration.hide/restore`; `GET /stages/:id` devolve `recommendation: null` quando oculta.
- **Onde**: `src/trail/stage-recommendation.ts`, `src/trail/use-cases/get-stage.use-case.ts`, `src/community/repositories/prisma-mentor-directory.repository.ts`, `src/trail/index.ts`, `src/trail/recommendation-hiding.int.test.ts`
- **Depende de**: A56
- **Reaproveita**: —
- **Requisito**: INT-09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Oculta some da etapa e do diretório de mentores
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A63: AccountAccess: estado e sanções

- **Repositório**: `nortly-api`
- **O quê**: `state(tx, userId, at)`, `suspend(tx, {...})`, `ban`, `lift` com `adminVersion` e revogação de refresh tokens.
- **Onde**: `src/auth/account-access.ts`, `src/auth/account-access.test.ts`, `src/auth/interfaces/account-sanction.repository.ts`, `src/auth/repositories/prisma-account-sanction.repository.ts`, `src/auth/index.ts`, `src/auth/account-access.int.test.ts`
- **Depende de**: A57
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Suspensão expira pelo relógio sem rotina
  - [x] Banimento não é levantado por `lift`
  - [x] Sanção revoga todas as famílias de refresh
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A64: Sanções barram acesso do aluno

- **Repositório**: `nortly-api`
- **O quê**: `403 account_suspended`/`account_banned` no guard, login, OAuth (callback redireciona com `?oauth=suspended|banned`) e refresh.
- **Onde**: `src/auth/guards/auth.guard.ts`, `src/auth/use-cases/login.use-case.ts`, `src/auth/use-cases/oauth-login.use-case.ts`, `src/auth/use-cases/refresh-session.use-case.ts`, `src/auth/controllers/auth.controller.ts`, `src/auth/account-sanctions.int.test.ts`
- **Depende de**: A63
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Usuário suspenso com access token válido recebe 403 na próxima chamada
  - [x] Fim da suspensão (data retrodatada no banco) libera o login
  - [x] W-02 registrado como pré-requisito de produção
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A65: AccountClosure extraído

- **Repositório**: `nortly-api`
- **O quê**: Mover os passos de fechamento para `AccountClosure.close(tx, userId, at)` e usar no `DeleteAccountUseCase`.
- **Onde**: `src/account/account-closure.ts`, `src/account/account-closure.test.ts`, `src/account/use-cases/delete-account.use-case.ts`, `src/account/index.ts`
- **Depende de**: nenhuma
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: unit
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] `DELETE /account` com o mesmo comportamento (testes existentes passam sem mudança de asserção)
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [x] A66: Fechamento esquece evidências do autor

- **Repositório**: `nortly-api`
- **O quê**: `AccountClosure` chama `ModerationCases.forgetAuthor`.
- **Onde**: `src/account/account-closure.ts`, `src/account/account-closure.test.ts`, `src/account/account.module.ts`
- **Depende de**: A65, A58
- **Reaproveita**: —
- **Requisito**: INT-09, INT-15
- **Testes**: unit
- **Gate**: quick — `npm run test` (nortly-api)
- **Pronto quando**:
  - [x] Após fechar a conta, casos do autor ficam com `target.available = false` e sem trecho
  - [x] `npm run test` aprovado sem reduzir a contagem de testes

### [~] A67: GET /admin/cases

- **Repositório**: `nortly-api`
- **O quê**: Lista com filtros, `overdue` e cursor.
- **Onde**: `src/admin/controllers/admin-cases.controller.ts`, `src/admin/use-cases/list-cases.use-case.ts`, `src/admin/use-cases/list-cases.use-case.test.ts`, `src/admin/dtos/admin-case.dto.ts`, `src/admin/admin-cases.int.test.ts`
- **Depende de**: A58, A11
- **Reaproveita**: —
- **Requisito**: INT-09, INT-14
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Abertos por `dueAt`; vencidos filtrados com datas retrodatadas no banco
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A68: GET /admin/cases/:caseId

- **Repositório**: `nortly-api`
- **O quê**: Detalhe com motivos agregados, alvo, histórico do autor e ações permitidas.
- **Onde**: `src/admin/controllers/admin-cases.controller.ts`, `src/admin/use-cases/get-case.use-case.ts`, `src/admin/use-cases/get-case.use-case.test.ts`, `src/admin/admin-cases.int.test.ts`
- **Depende de**: A67
- **Reaproveita**: —
- **Requisito**: INT-09, INT-15
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Nenhum id de denunciante na resposta
  - [x] Alvo expurgado aparece como indisponível
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A69: POST decisão de caso

- **Repositório**: `nortly-api`
- **O quê**: `ignore`, `remove`, `suspend` (7 dias, opcionalmente removendo) sob idempotência e versão.
- **Onde**: `src/admin/controllers/admin-cases.controller.ts`, `src/admin/use-cases/decide-case.use-case.ts`, `src/admin/use-cases/decide-case.use-case.test.ts`, `src/admin/admin-cases-decision.int.test.ts`
- **Depende de**: A68, A61, A62, A63, A05
- **Reaproveita**: —
- **Requisito**: INT-05, INT-09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Remover post: some do feed para todos
  - [ ] Suspender: autor recebe 403 na próxima chamada
  - [x] Múltiplas denúncias geram uma sanção só
  - [x] Evento `case.decided`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A70: POST desfazer decisão de caso

- **Repositório**: `nortly-api`
- **O quê**: Compensação: restaura conteúdo existente e levanta a suspensão criada pela decisão.
- **Onde**: `src/admin/controllers/admin-cases.controller.ts`, `src/admin/use-cases/undo-case-decision.use-case.ts`, `src/admin/use-cases/undo-case-decision.use-case.test.ts`, `src/admin/admin-cases-decision.int.test.ts`
- **Depende de**: A69
- **Reaproveita**: —
- **Requisito**: INT-05, INT-09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Suspensão substituída por banimento não é levantada
  - [x] Fora da janela: 409
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A71: Rotina de expurgo de evidências

- **Repositório**: `nortly-api`
- **O quê**: Rotina `evidence-purge` (`40 3 * * *`): apaga `evidence` de casos resolvidos há mais de 30 dias.
- **Onde**: `src/moderation/use-cases/purge-evidence.use-case.ts`, `src/moderation/use-cases/purge-evidence.use-case.test.ts`, `src/jobs/scheduled-jobs.ts`, `src/jobs/jobs.module.ts`, `src/moderation/purge-evidence.int.test.ts`
- **Depende de**: A58, A30
- **Reaproveita**: —
- **Requisito**: INT-09, D11
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Casos abertos nunca são expurgados
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A72: GET /admin/users

- **Repositório**: `nortly-api`
- **O quê**: Busca por prefixo de e-mail ou nome (≥ 3 caracteres) com status calculado e plano.
- **Onde**: `src/admin/controllers/admin-users.controller.ts`, `src/admin/use-cases/search-users.use-case.ts`, `src/admin/use-cases/search-users.use-case.test.ts`, `src/admin/dtos/admin-user.dto.ts`, `src/admin/admin-users.int.test.ts`
- **Depende de**: A63, A11
- **Reaproveita**: `PlanTiers` do billing
- **Requisito**: INT-10, INT-15, D09
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Revisor: 403
  - [x] `q` curto: 422
  - [x] Projeção sem campos de perfil, IA ou currículo
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A73: GET /admin/users/:userId

- **Repositório**: `nortly-api`
- **O quê**: Detalhe com carreira, sanções, casos e `purgeAt`.
- **Onde**: `src/admin/controllers/admin-users.controller.ts`, `src/admin/use-cases/get-admin-user.use-case.ts`, `src/admin/use-cases/get-admin-user.use-case.test.ts`, `src/admin/admin-users.int.test.ts`
- **Depende de**: A72
- **Reaproveita**: —
- **Requisito**: INT-10, INT-15
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Chaves iguais ao contrato
  - [x] 404 `user_not_found`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A74: Suspender e reativar conta

- **Repositório**: `nortly-api`
- **O quê**: Suspensão de 1 a 30 dias e reativação que só levanta suspensão.
- **Onde**: `src/admin/controllers/admin-users.controller.ts`, `src/admin/use-cases/suspend-user.use-case.ts`, `src/admin/use-cases/reactivate-user.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-users-actions.int.test.ts`
- **Depende de**: A73, A05
- **Reaproveita**: —
- **Requisito**: INT-10, D06
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Reativar conta banida: 409 `not_suspended`
  - [x] Versão obsoleta: 409
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A75: Banir conta

- **Repositório**: `nortly-api`
- **O quê**: Banimento com confirmação `BANIR` e MFA recente.
- **Onde**: `src/admin/controllers/admin-users.controller.ts`, `src/admin/use-cases/ban-user.use-case.ts`, `src/admin/use-cases/ban-user.use-case.test.ts`, `src/admin/admin-users-actions.int.test.ts`
- **Depende de**: A74, A17
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Sem MFA recente: 403 `recent_mfa_required`
  - [x] Sem desfazer genérico
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A76: Excluir conta

- **Repositório**: `nortly-api`
- **O quê**: Fechamento pelo `AccountClosure` com confirmação `EXCLUIR` e MFA recente; expurgo em 30 dias pela rotina existente.
- **Onde**: `src/admin/controllers/admin-users.controller.ts`, `src/admin/use-cases/delete-user.use-case.ts`, `src/admin/use-cases/delete-user.use-case.test.ts`, `src/admin/admin-users-actions.int.test.ts`
- **Depende de**: A75, A66
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Conta fica `closed` com `purgeAt`
  - [x] Sessões do aluno revogadas
  - [x] Evento `account.deleted`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [x] C19: Denúncias: lista e detalhe

- **Repositório**: `nortly-web/admin`
- **O quê**: Lista com filtros e cursor no servidor; detalhe com alvo indisponível e histórico.
- **Onde**: `admin/src/features/moderation/services/cases.service.ts`, `admin/src/features/moderation/schemas/case.schema.ts`, `admin/src/features/moderation/pages/*.tsx`
- **Depende de**: C12, A68
- **Reaproveita**: —
- **Requisito**: INT-09
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Prazo mostrado a partir de `dueAt` absoluto
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C20: Decisão de denúncia

- **Repositório**: `nortly-web/admin`
- **O quê**: Ignorar, remover, suspender, desfazer e conflito com preservação do motivo.
- **Onde**: `admin/src/features/moderation/hooks/use-case-decision.ts`, `admin/src/features/moderation/components/*.tsx`
- **Depende de**: C19, A70
- **Reaproveita**: —
- **Requisito**: INT-05, INT-09
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Só as `allowedActions` aparecem
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C21: Usuários: busca e detalhe

- **Repositório**: `nortly-web/admin`
- **O quê**: Busca no servidor com mínimo de 3 caracteres e detalhe do contrato.
- **Onde**: `admin/src/features/users/services/users.service.ts`, `admin/src/features/users/schemas/user.schema.ts`, `admin/src/features/users/pages/*.tsx`
- **Depende de**: C12, A73
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Campos removidos do preview (`cvCount`, `interviewCount`, `level`) não aparecem
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C22: Ações de conta

- **Repositório**: `nortly-web/admin`
- **O quê**: Suspender (1–30 dias), reativar, banir e excluir com confirmação digitada e step-up.
- **Onde**: `admin/src/features/users/hooks/use-user-actions.ts`, `admin/src/features/users/components/*.tsx`
- **Depende de**: C21, A76, C08
- **Reaproveita**: —
- **Requisito**: INT-10
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Banir e excluir pedem o código quando o MFA não é recente
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C23: Mocks do Marco 3

- **Repositório**: `nortly-web/admin`
- **O quê**: Handlers de casos e contas nos contratos novos.
- **Onde**: `admin/src/mocks/operations.handlers.ts`, `admin/src/mocks/operations-fixtures/`
- **Depende de**: C20, C22
- **Reaproveita**: —
- **Requisito**: INT-01
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Preview mock navega denúncias e usuários
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [ ] R03: Verificação do Marco 3

- **Repositório**: `nortly-web/admin`
- **O quê**: Navegação real: denúncia pelo web do aluno, caso no Admin, remoção visível no feed, suspensão barrando o aluno, reativação e exclusão.
- **Onde**: `.specs/features/admin-integration/validation-m3.md`
- **Depende de**: A64, A71, A76, C23
- **Reaproveita**: —
- **Requisito**: INT-09, INT-10
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Gates das duas pontas aprovados
  - [ ] W-02 conferido em produção antes da primeira sanção real
  - [ ] `npm run check:admin` aprovado sem reduzir a contagem de testes

## Marco 4 — Configurações, equipe e visão geral (INT-11 a INT-14)

```mermaid
graph LR
  A02([A02]):::prev
  A04([A04]):::prev
  A05([A05]):::prev
  A06([A06]):::prev
  A08([A08]):::prev
  A11([A11]):::prev
  A12([A12]):::prev
  A17([A17]):::prev
  A24([A24]):::prev
  A29([A29]):::prev
  C12([C12]):::prev
  A35([A35]):::prev
  A57([A57]):::prev
  A67([A67]):::prev
  A57 --> A77
  A77 --> A78
  A77 --> A79
  A77 --> A80
  A78 --> A81
  A11 --> A81
  A05 --> A81
  A81 --> A82
  A79 --> A82
  A82 --> A83
  A80 --> A83
  A02 --> A84
  A06 --> A84
  A11 --> A84
  A05 --> A84
  A17 --> A84
  A84 --> A85
  A12 --> A85
  A11 --> A86
  A05 --> A86
  A17 --> A86
  A86 --> A87
  A86 --> A88
  A84 --> A88
  A24 --> A89
  A35 --> A89
  A67 --> A89
  A29 --> A89
  A04 --> A90
  A08 --> A90
  C12 --> C24
  A83 --> C24
  C12 --> C25
  A88 --> C25
  C25 --> C26
  A85 --> C26
  C12 --> C27
  A89 --> C27
  C24 --> C28
  C26 --> C28
  C27 --> C28
  A90 --> R04
  A87 --> R04
  C28 --> R04
  classDef prev fill:#eee,stroke:#999,color:#555
```

Nós arredondados em cinza são tarefas de marcos anteriores.

### [~] A77: Migração: flags, parceiros e avisos

- **Repositório**: `nortly-api`
- **O quê**: `FeatureFlag` (insere as 3 ligadas), `Partner`, `Material.partnerId`, `GlobalNotice` e índice parcial de aviso publicado.
- **Onde**: `prisma/schema.prisma`, `prisma/migrations/<ts>_settings/`, `src/database/schema.int.test.ts`
- **Depende de**: A57
- **Reaproveita**: —
- **Requisito**: INT-11, INT-12
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Segundo aviso publicado viola o índice
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A78: Módulo settings e bloqueio por flag

- **Repositório**: `nortly-api`
- **O quê**: `FeatureFlags.require(tx, key)` lança `403 feature_disabled`; chamado no início dos três use-cases.
- **Onde**: `src/settings/settings.module.ts`, `src/settings/index.ts`, `src/settings/feature-flags.ts`, `src/settings/feature-flags.test.ts`, `src/ai-tools/use-cases/analyze-resume.use-case.ts`, `src/ai-tools/use-cases/start-interview.use-case.ts`, `src/rooms/use-cases/create-room.use-case.ts`, `src/settings/feature-flags.int.test.ts`
- **Depende de**: A77
- **Reaproveita**: —
- **Requisito**: INT-11
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Flag desligada: nova análise, nova entrevista e nova sala recusadas
  - [x] Entrevista iniciada antes conclui normalmente
  - [x] Resultados salvos continuam acessíveis
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A79: Parceiros no catálogo

- **Repositório**: `nortly-api`
- **O quê**: `Partners.create/update/list`; `findStageResources` omite material de parceiro pausado.
- **Onde**: `src/content/partners.ts`, `src/content/partners.test.ts`, `src/content/repositories/prisma-content.repository.ts`, `src/content/index.ts`, `src/content/partners.int.test.ts`
- **Depende de**: A77
- **Reaproveita**: —
- **Requisito**: INT-11
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Pausar parceiro tira o material de `GET /stages/:id` sem apagar a linha
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A80: Aviso global e GET /config

- **Repositório**: `nortly-api`
- **O quê**: `GlobalNotices.create/update/publish/retire` e rota pública `GET /config`.
- **Onde**: `src/settings/global-notices.ts`, `src/settings/global-notices.test.ts`, `src/settings/controllers/config.controller.ts`, `src/settings/use-cases/get-public-config.use-case.ts`, `src/settings/config.int.test.ts`
- **Depende de**: A77
- **Reaproveita**: —
- **Requisito**: INT-12, D10
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Publicar retira o anterior na mesma transação
  - [ ] `GET /config` nunca traz flags, rascunhos ou equipe
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A81: GET /admin/settings e PUT de flag

- **Repositório**: `nortly-api`
- **O quê**: Leitura das configurações e alteração de flag com motivo, versão e auditoria.
- **Onde**: `src/admin/controllers/admin-settings.controller.ts`, `src/admin/use-cases/get-settings.use-case.ts`, `src/admin/use-cases/set-flag.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-settings.int.test.ts`
- **Depende de**: A78, A11, A05
- **Reaproveita**: —
- **Requisito**: INT-11
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Revisor: 403
  - [x] Evento `settings.flag_changed`
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A82: Endpoints de parceiros

- **Repositório**: `nortly-api`
- **O quê**: Criar e atualizar parceiro (URL `https`), com versão e auditoria.
- **Onde**: `src/admin/controllers/admin-settings.controller.ts`, `src/admin/use-cases/create-partner.use-case.ts`, `src/admin/use-cases/update-partner.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-settings.int.test.ts`
- **Depende de**: A81, A79
- **Reaproveita**: —
- **Requisito**: INT-11
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] URL `http`: 422
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A83: Endpoints de avisos

- **Repositório**: `nortly-api`
- **O quê**: Criar, editar rascunho, publicar e retirar aviso.
- **Onde**: `src/admin/controllers/admin-settings.controller.ts`, `src/admin/use-cases/*-notice.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-settings.int.test.ts`
- **Depende de**: A82, A80
- **Reaproveita**: —
- **Requisito**: INT-12
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Editar aviso publicado: 409
  - [ ] Publicação aparece em `GET /config` sem deploy
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A84: Convites

- **Repositório**: `nortly-api`
- **O quê**: Criar (MFA recente), reenviar e revogar convite; token só como hash; e-mail pelo outbox.
- **Onde**: `src/staff/staff-invites.ts`, `src/staff/staff-invites.test.ts`, `src/admin/controllers/admin-team.controller.ts`, `src/admin/use-cases/create-invite.use-case.ts`, `src/admin/use-cases/resend-invite.use-case.ts`, `src/admin/use-cases/revoke-invite.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-invites.int.test.ts`
- **Depende de**: A02, A06, A11, A05, A17
- **Reaproveita**: —
- **Requisito**: INT-13
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] E-mail com acesso ou convite pendente: 409
  - [x] Reenviar revoga o token anterior
  - [ ] Linha do outbox criada na mesma transação; `delivery` reflete `MailOutbox.status`
  - [ ] Bloqueio de produção: exige `Mailer` real (D12)
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes
- **Bloqueado**: não existe `Mailer` real (D12). A API cria o convite, grava o token só como hash e enfileira o e-mail no outbox na mesma transação; em produção, com o `LogMailer` (`delivers: false`), `POST /admin/team/invites` e o reenvio respondem `503 mail_unavailable` e nenhum convite sai. Só libera quando houver provedor de e-mail escolhido e configurado. Os testes de integração não foram executados.

### [~] A85: Aceite do convite pelo Google

- **Repositório**: `nortly-api`
- **O quê**: `google/start?invite=` guarda o convite no state; callback exige e-mail verificado igual, cria membro e abre sessão `mfa_pending`.
- **Onde**: `src/staff/use-cases/start-admin-oauth.use-case.ts`, `src/staff/use-cases/complete-admin-oauth.use-case.ts`, `src/staff/use-cases/complete-admin-oauth.use-case.test.ts`, `src/staff/admin-invite-accept.int.test.ts`
- **Depende de**: A84, A12
- **Reaproveita**: —
- **Requisito**: INT-13
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] E-mail diferente: `erro=convite_email` e convite intacto
  - [x] Convite usado, expirado ou revogado: `erro=convite_invalido`
  - [ ] Membro só opera após matrícula do MFA
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A86: Papel e revogação de membro

- **Repositório**: `nortly-api`
- **O quê**: Mudar papel e revogar com `lockFor(tx, 'staff-founders')` e contagem de Fundadores ativos.
- **Onde**: `src/staff/staff-directory.ts`, `src/staff/staff-directory.test.ts`, `src/admin/controllers/admin-team.controller.ts`, `src/admin/use-cases/change-member-role.use-case.ts`, `src/admin/use-cases/revoke-member.use-case.ts`, `src/admin/use-cases/*.test.ts`, `src/admin/admin-team.int.test.ts`
- **Depende de**: A11, A05, A17
- **Reaproveita**: —
- **Requisito**: INT-03, INT-13
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [ ] Dois Fundadores removendo o último acesso ao mesmo tempo: só um confirma
  - [x] Alterar a si mesmo: 422 `self_change`
  - [ ] Revogado recebe 401 na chamada seguinte
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A87: Reset assistido de MFA

- **Repositório**: `nortly-api`
- **O quê**: Outro Fundador com MFA recente apaga o fator e revoga sessões.
- **Onde**: `src/admin/controllers/admin-team.controller.ts`, `src/admin/use-cases/reset-member-mfa.use-case.ts`, `src/admin/use-cases/reset-member-mfa.use-case.test.ts`, `src/admin/admin-team.int.test.ts`
- **Depende de**: A86
- **Reaproveita**: —
- **Requisito**: INT-13
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Reset de si mesmo: 422 `self_reset`
  - [ ] Próxima entrada do membro exige nova matrícula
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A88: GET /admin/team

- **Repositório**: `nortly-api`
- **O quê**: Membros e convites com estado de entrega.
- **Onde**: `src/admin/controllers/admin-team.controller.ts`, `src/admin/use-cases/get-team.use-case.ts`, `src/admin/use-cases/get-team.use-case.test.ts`, `src/admin/admin-team.int.test.ts`
- **Depende de**: A86, A84
- **Reaproveita**: —
- **Requisito**: INT-13
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Convite expirado aparece como `expired` pelo relógio do servidor
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A89: GET /admin/overview

- **Repositório**: `nortly-api`
- **O quê**: Filas e atividade por papel; métricas definidas no contrato só para Fundador.
- **Onde**: `src/admin/controllers/admin-overview.controller.ts`, `src/admin/use-cases/get-overview.use-case.ts`, `src/admin/use-cases/get-overview.use-case.test.ts`, `src/admin/admin-overview.int.test.ts`
- **Depende de**: A24, A35, A67, A29
- **Reaproveita**: —
- **Requisito**: INT-14
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Contagens batem com as listas
  - [x] Revisor recebe `metrics: []` e atividade filtrada
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [~] A90: Rotina de retenção da auditoria

- **Repositório**: `nortly-api`
- **O quê**: Rotina `audit-retention` (`50 3 * * *`): apaga eventos com mais de 365 dias.
- **Onde**: `src/audit/use-cases/purge-audit.use-case.ts`, `src/audit/use-cases/purge-audit.use-case.test.ts`, `src/jobs/scheduled-jobs.ts`, `src/audit/purge-audit.int.test.ts`
- **Depende de**: A04, A08
- **Reaproveita**: —
- **Requisito**: INT-05, D11
- **Testes**: integration
- **Gate**: full — `npm run check` (nortly-api)
- **Pronto quando**:
  - [x] Eventos dentro do prazo ficam
  - [ ] `npm run check` aprovado sem reduzir a contagem de testes

### [x] C24: Configurações

- **Repositório**: `nortly-web/admin`
- **O quê**: Flags com motivo, parceiros sem cliques e ciclo do aviso (rascunho, publicar, retirar).
- **Onde**: `admin/src/features/settings/services/settings.service.ts`, `admin/src/features/settings/schemas/*.ts`, `admin/src/features/settings/pages/settings-page.tsx`, `admin/src/features/settings/components/*.tsx`
- **Depende de**: C12, A83
- **Reaproveita**: —
- **Requisito**: INT-11, INT-12
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Não há contagem de cliques na tela
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C25: Equipe e convites

- **Repositório**: `nortly-web/admin`
- **O quê**: Membros, convites (estado de entrega), papel, revogação e reset de MFA com step-up.
- **Onde**: `admin/src/features/team/services/team.service.ts`, `admin/src/features/team/schemas/team.schema.ts`, `admin/src/features/team/pages/team-page.tsx`, `admin/src/features/team/components/*.tsx`
- **Depende de**: C12, A88
- **Reaproveita**: —
- **Requisito**: INT-13
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Último Fundador: mensagem do 409 `last_founder`
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C26: Tela de aceite de convite

- **Repositório**: `nortly-web/admin`
- **O quê**: `/convite?token=` explica o convite e leva a `google/start?invite=`; token não fica em storage.
- **Onde**: `admin/src/routes/convite.tsx`, `admin/src/features/auth/pages/invite-page.tsx`
- **Depende de**: C25, A85
- **Reaproveita**: —
- **Requisito**: INT-13
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Erros `convite_email` e `convite_invalido` com mensagens próprias
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [x] C27: Visão geral

- **Repositório**: `nortly-web/admin`
- **O quê**: Filas, métricas com definição e período, atividade.
- **Onde**: `admin/src/features/overview/services/overview.service.ts`, `admin/src/features/overview/schemas/overview.schema.ts`, `admin/src/features/overview/pages/overview-page.tsx`
- **Depende de**: C12, A89
- **Reaproveita**: —
- **Requisito**: INT-14
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [x] Métrica ausente não vira zero
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [~] C28: Mocks do Marco 4

- **Repositório**: `nortly-web/admin`
- **O quê**: Handlers de configurações, equipe e visão geral nos contratos novos.
- **Onde**: `admin/src/mocks/control.handlers.ts`, `admin/src/mocks/control-fixtures/`
- **Depende de**: C24, C26, C27
- **Reaproveita**: —
- **Requisito**: INT-01
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Preview mock navega as 14 telas
  - [x] `npm run check:admin` aprovado sem reduzir a contagem de testes

### [ ] R04: Verificação final e liberação

- **Repositório**: `nortly-web/admin`
- **O quê**: Roteiro completo com mock desligado, pipeline separado do `dist-admin`, checklist de CORS, OAuth (redirect do Admin no cliente Google) e variáveis de produção.
- **Onde**: `.specs/features/admin-integration/validation-m4.md`, `docs/deploy-admin.md`
- **Depende de**: A90, A87, C28
- **Reaproveita**: —
- **Requisito**: INT-16
- **Testes**: none
- **Gate**: build — `npm run check:admin` (nortly-web)
- **Pronto quando**:
  - [ ] Gates das duas pontas aprovados
  - [ ] Checklist de produção revisado pelo dono do produto
  - [ ] `npm run check:admin` aprovado sem reduzir a contagem de testes

## Rastreabilidade

| Requisito | Tarefas                                                                                            |
| --------- | -------------------------------------------------------------------------------------------------- |
| INT-01    | A13, C01, C02, C04, C12, R01, C18, C23, C28                                                        |
| INT-02    | A01, A02, A07, A10, A11, A12, A13, A30, C04, C05, R01                                              |
| INT-03    | A00, A10, A11, A19, R01, A86                                                                       |
| INT-04    | A01, A02, A09, A14, A15, A16, A17, A18, C06, C07, C08, R01                                         |
| INT-05    | A03, A04, A05, A06, A08, A23, A26, A27, A29, A30, C10, C11, R01, A33, A36, A37, A69, A70, C20, A90 |
| INT-06    | A20, A21, A22, A23, A24, A25, A26, A28, C09, C10, R01                                              |
| INT-07    | A32, A33, A34, A35, A36, A37, A38, A54, C13, R02                                                   |
| INT-08    | A39, A40, A41, A42, A43, A44, A45, A46, A47, A48, A49, A50, A51, A52, A53, C14, C15, C16, C17, R02 |
| INT-09    | A56, A58, A59, A60, A61, A62, A66, A67, A68, A69, A70, A71, C19, C20, R03                          |
| INT-10    | A57, A63, A64, A65, A72, A73, A74, A75, A76, C21, C22, R03                                         |
| INT-11    | A77, A78, A79, A81, A82, C24                                                                       |
| INT-12    | A77, A80, A83, C24                                                                                 |
| INT-13    | A02, A06, A29, A84, A85, A86, A87, A88, C25, C26                                                   |
| INT-14    | A24, C09, A34, A67, A89, C27                                                                       |
| INT-15    | A11, A25, R01, A66, A68, A72, A73                                                                  |
| INT-16    | A00, A31, C03, R01, A39, A40, A55, R04                                                             |
| D01       | A11                                                                                                |
| D02       | A12                                                                                                |
| D03       | A01                                                                                                |
| D04       | A23                                                                                                |
| D05       | A01                                                                                                |
| D06       | A74                                                                                                |
| D07       | A39, A42, A52                                                                                      |
| D08       | A54                                                                                                |
| D09       | A72                                                                                                |
| D10       | A80                                                                                                |
| D11       | A58, A71, A90                                                                                      |
| D12       | A03, A06, A22                                                                                      |

## Validação antes da aprovação

### Granularidade

| Tarefa | Escopo                                             | Situação |
| ------ | -------------------------------------------------- | -------- |
| A00    | documentação                                       | ✅       |
| A01    | 1 unidade (3 arquivos de código)                   | ✅       |
| A02    | 1 migração                                         | ✅       |
| A03    | 1 migração                                         | ✅       |
| A04    | 1 unidade (6 arquivos de código)                   | ✅       |
| A05    | 1 unidade (3 arquivos de código)                   | ✅       |
| A06    | 1 unidade (5 arquivos de código)                   | ✅       |
| A07    | 1 unidade (3 arquivos de código)                   | ✅       |
| A08    | 1 unidade (2 arquivos de código)                   | ✅       |
| A09    | 1 unidade (3 arquivos de código)                   | ✅       |
| A10    | 1 unidade (9 arquivos de código)                   | ✅       |
| A11    | 1 unidade (7 arquivos de código)                   | ✅       |
| A12    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A13    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A14    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A15    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A16    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A17    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A18    | 1 unidade (3 arquivos de código)                   | ✅       |
| A19    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A20    | 1 migração                                         | ✅       |
| A21    | 1 unidade (4 arquivos de código)                   | ✅       |
| A22    | 1 migração                                         | ✅       |
| A23    | 1 unidade (6 arquivos de código)                   | ✅       |
| A24    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A25    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A26    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A27    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A28    | 1 unidade (2 arquivos de código)                   | ✅       |
| A29    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A30    | 1 unidade (3 arquivos de código)                   | ✅       |
| A31    | documentação                                       | ✅       |
| C01    | 1 tela/fluxo do cliente                            | ✅       |
| C02    | 1 tela/fluxo do cliente                            | ✅       |
| C03    | 1 tela/fluxo do cliente                            | ✅       |
| C04    | 1 tela/fluxo do cliente                            | ✅       |
| C05    | 1 tela/fluxo do cliente                            | ✅       |
| C06    | 1 tela/fluxo do cliente                            | ✅       |
| C07    | 1 tela/fluxo do cliente                            | ✅       |
| C08    | 1 tela/fluxo do cliente                            | ✅       |
| C09    | 1 tela/fluxo do cliente                            | ✅       |
| C10    | 1 tela/fluxo do cliente                            | ✅       |
| C11    | 1 tela/fluxo do cliente                            | ✅       |
| C12    | 1 tela/fluxo do cliente                            | ✅       |
| R01    | 1 tela/fluxo do cliente                            | ✅       |
| A32    | 1 migração                                         | ✅       |
| A33    | 1 unidade (3 arquivos de código)                   | ✅       |
| A34    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A35    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A36    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A37    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A38    | 1 unidade (2 arquivos de código)                   | ✅       |
| A39    | 1 migração                                         | ✅       |
| A40    | 1 unidade (3 arquivos de código)                   | ✅       |
| A41    | 1 unidade (3 arquivos de código)                   | ✅       |
| A42    | 1 unidade (4 arquivos de código)                   | ✅       |
| A43    | 1 unidade (1 arquivos de código)                   | ✅       |
| A44    | 1 unidade (1 arquivos de código)                   | ✅       |
| A45    | 1 unidade (2 arquivos de código)                   | ✅       |
| A46    | 1 unidade (2 arquivos de código)                   | ✅       |
| A47    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A48    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A49    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A50    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A51    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A52    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A53    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A54    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A55    | 1 migração                                         | ✅       |
| C13    | 1 tela/fluxo do cliente                            | ✅       |
| C14    | 1 tela/fluxo do cliente                            | ✅       |
| C15    | 1 tela/fluxo do cliente                            | ✅       |
| C16    | 1 tela/fluxo do cliente                            | ✅       |
| C17    | 1 tela/fluxo do cliente                            | ✅       |
| C18    | 1 tela/fluxo do cliente                            | ✅       |
| R02    | 1 tela/fluxo do cliente                            | ✅       |
| A56    | 1 migração                                         | ✅       |
| A57    | 1 migração                                         | ✅       |
| A58    | 1 unidade (6 arquivos de código)                   | ✅       |
| A59    | 1 unidade (2 arquivos de código)                   | ✅       |
| A60    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A61    | 1 unidade (5 arquivos de código)                   | ✅       |
| A62    | 1 unidade (4 arquivos de código)                   | ✅       |
| A63    | 1 unidade (4 arquivos de código)                   | ✅       |
| A64    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A65    | 1 unidade (3 arquivos de código)                   | ✅       |
| A66    | 1 unidade (2 arquivos de código)                   | ✅       |
| A67    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A68    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A69    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A70    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A71    | 1 unidade (3 arquivos de código)                   | ✅       |
| A72    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A73    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A74    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A75    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A76    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| C19    | 1 tela/fluxo do cliente                            | ✅       |
| C20    | 1 tela/fluxo do cliente                            | ✅       |
| C21    | 1 tela/fluxo do cliente                            | ✅       |
| C22    | 1 tela/fluxo do cliente                            | ✅       |
| C23    | 1 tela/fluxo do cliente                            | ✅       |
| R03    | 1 tela/fluxo do cliente                            | ✅       |
| A77    | 1 migração                                         | ✅       |
| A78    | 1 unidade (6 arquivos de código)                   | ✅       |
| A79    | 1 unidade (3 arquivos de código)                   | ✅       |
| A80    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A81    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A82    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A83    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A84    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A85    | 1 unidade (2 arquivos de código)                   | ✅       |
| A86    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A87    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A88    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A89    | 1 fatia de endpoint (controller, use-case, testes) | ✅       |
| A90    | 1 unidade (2 arquivos de código)                   | ✅       |
| C24    | 1 tela/fluxo do cliente                            | ✅       |
| C25    | 1 tela/fluxo do cliente                            | ✅       |
| C26    | 1 tela/fluxo do cliente                            | ✅       |
| C27    | 1 tela/fluxo do cliente                            | ✅       |
| C28    | 1 tela/fluxo do cliente                            | ✅       |
| R04    | 1 tela/fluxo do cliente                            | ✅       |

Fatias de endpoint juntam controller, use-case e testes do mesmo endpoint, porque o lint e o gate só passam com os três juntos.

### Diagrama × dependências

| Tarefa | Depende de (corpo)      | Setas no diagrama       | Situação |
| ------ | ----------------------- | ----------------------- | -------- |
| A00    | —                       | —                       | ✅       |
| A01    | —                       | —                       | ✅       |
| A02    | A01                     | A01                     | ✅       |
| A03    | A02                     | A02                     | ✅       |
| A04    | A03                     | A03                     | ✅       |
| A05    | A04                     | A04                     | ✅       |
| A06    | A03                     | A03                     | ✅       |
| A07    | —                       | —                       | ✅       |
| A08    | A06                     | A06                     | ✅       |
| A09    | A01                     | A01                     | ✅       |
| A10    | A02                     | A02                     | ✅       |
| A11    | A10                     | A10                     | ✅       |
| A12    | A07, A11, A04           | A07, A11, A04           | ✅       |
| A13    | A11                     | A11                     | ✅       |
| A14    | A09, A13                | A09, A13                | ✅       |
| A15    | A14                     | A14                     | ✅       |
| A16    | A15                     | A15                     | ✅       |
| A17    | A15                     | A15                     | ✅       |
| A18    | A10, A04                | A10, A04                | ✅       |
| A19    | A11                     | A11                     | ✅       |
| A20    | A03                     | A03                     | ✅       |
| A21    | A20                     | A20                     | ✅       |
| A22    | A20                     | A20                     | ✅       |
| A23    | A21, A22, A04           | A21, A22, A04           | ✅       |
| A24    | A23, A19                | A23, A19                | ✅       |
| A25    | A24                     | A24                     | ✅       |
| A26    | A25, A05                | A25, A05                | ✅       |
| A27    | A26                     | A26                     | ✅       |
| A28    | A23                     | A23                     | ✅       |
| A29    | A11, A04                | A11, A04                | ✅       |
| A30    | A10, A05, A08           | A10, A05, A08           | ✅       |
| A31    | A18, A27, A28, A29, A30 | A18, A27, A28, A29, A30 | ✅       |
| C01    | —                       | —                       | ✅       |
| C02    | C01                     | C01                     | ✅       |
| C03    | C02                     | C02                     | ✅       |
| C04    | C03, A13                | C03, A13                | ✅       |
| C05    | C04, A12                | C04, A12                | ✅       |
| C06    | C05, A14                | C05, A14                | ✅       |
| C07    | C06, A16                | C06, A16                | ✅       |
| C08    | C07, A17                | C07, A17                | ✅       |
| C09    | C04, A24                | C04, A24                | ✅       |
| C10    | C09, A27                | C09, A27                | ✅       |
| C11    | C04, A29                | C04, A29                | ✅       |
| C12    | C08, C10, C11           | C08, C10, C11           | ✅       |
| R01    | A31, C12                | A31, C12                | ✅       |
| A32    | A22                     | A22                     | ✅       |
| A33    | A32, A23                | A32, A23                | ✅       |
| A34    | A33                     | A33                     | ✅       |
| A35    | A34                     | A34                     | ✅       |
| A36    | A35, A05                | A35, A05                | ✅       |
| A37    | A36                     | A36                     | ✅       |
| A38    | A33                     | A33                     | ✅       |
| A39    | A32                     | A32                     | ✅       |
| A40    | A39                     | A39                     | ✅       |
| A41    | A40                     | A40                     | ✅       |
| A42    | A41                     | A41                     | ✅       |
| A43    | A42                     | A42                     | ✅       |
| A44    | A41                     | A41                     | ✅       |
| A45    | A39                     | A39                     | ✅       |
| A46    | A45, A41                | A45, A41                | ✅       |
| A47    | A41, A11                | A41, A11                | ✅       |
| A48    | A47, A05                | A47, A05                | ✅       |
| A49    | A46, A48                | A46, A48                | ✅       |
| A50    | A49                     | A49                     | ✅       |
| A51    | A50                     | A50                     | ✅       |
| A52    | A51, A45                | A51, A45                | ✅       |
| A53    | A52                     | A52                     | ✅       |
| A54    | A52, A36                | A52, A36                | ✅       |
| A55    | A53, A43, A44           | A53, A43, A44           | ✅       |
| C13    | C12, A37                | C12, A37                | ✅       |
| C14    | C12, A47                | C12, A47                | ✅       |
| C15    | C14                     | C14                     | ✅       |
| C16    | C15, A50                | C15, A50                | ✅       |
| C17    | C16, A53                | C16, A53                | ✅       |
| C18    | C13, C17                | C13, C17                | ✅       |
| R02    | A55, A54, A38, C18      | A55, A54, A38, C18      | ✅       |
| A56    | A39                     | A39                     | ✅       |
| A57    | A56                     | A56                     | ✅       |
| A58    | A56                     | A56                     | ✅       |
| A59    | A58                     | A58                     | ✅       |
| A60    | A58                     | A58                     | ✅       |
| A61    | A56                     | A56                     | ✅       |
| A62    | A56                     | A56                     | ✅       |
| A63    | A57                     | A57                     | ✅       |
| A64    | A63                     | A63                     | ✅       |
| A65    | —                       | —                       | ✅       |
| A66    | A65, A58                | A65, A58                | ✅       |
| A67    | A58, A11                | A58, A11                | ✅       |
| A68    | A67                     | A67                     | ✅       |
| A69    | A68, A61, A62, A63, A05 | A68, A61, A62, A63, A05 | ✅       |
| A70    | A69                     | A69                     | ✅       |
| A71    | A58, A30                | A58, A30                | ✅       |
| A72    | A63, A11                | A63, A11                | ✅       |
| A73    | A72                     | A72                     | ✅       |
| A74    | A73, A05                | A73, A05                | ✅       |
| A75    | A74, A17                | A74, A17                | ✅       |
| A76    | A75, A66                | A75, A66                | ✅       |
| C19    | C12, A68                | C12, A68                | ✅       |
| C20    | C19, A70                | C19, A70                | ✅       |
| C21    | C12, A73                | C12, A73                | ✅       |
| C22    | C21, A76, C08           | C21, A76, C08           | ✅       |
| C23    | C20, C22                | C20, C22                | ✅       |
| R03    | A64, A71, A76, C23      | A64, A71, A76, C23      | ✅       |
| A77    | A57                     | A57                     | ✅       |
| A78    | A77                     | A77                     | ✅       |
| A79    | A77                     | A77                     | ✅       |
| A80    | A77                     | A77                     | ✅       |
| A81    | A78, A11, A05           | A78, A11, A05           | ✅       |
| A82    | A81, A79                | A81, A79                | ✅       |
| A83    | A82, A80                | A82, A80                | ✅       |
| A84    | A02, A06, A11, A05, A17 | A02, A06, A11, A05, A17 | ✅       |
| A85    | A84, A12                | A84, A12                | ✅       |
| A86    | A11, A05, A17           | A11, A05, A17           | ✅       |
| A87    | A86                     | A86                     | ✅       |
| A88    | A86, A84                | A86, A84                | ✅       |
| A89    | A24, A35, A67, A29      | A24, A35, A67, A29      | ✅       |
| A90    | A04, A08                | A04, A08                | ✅       |
| C24    | C12, A83                | C12, A83                | ✅       |
| C25    | C12, A88                | C12, A88                | ✅       |
| C26    | C25, A85                | C25, A85                | ✅       |
| C27    | C12, A89                | C12, A89                | ✅       |
| C28    | C24, C26, C27           | C24, C26, C27           | ✅       |
| R04    | A90, A87, C28           | A90, A87, C28           | ✅       |

O diagrama de cada marco é gerado a partir do campo "Depende de"; nenhuma dependência aponta para tarefa posterior na ordem do documento.

### Testes no mesmo passo

| Tarefa | Camada mais exigente    | Matriz exige | Tarefa diz  | Situação |
| ------ | ----------------------- | ------------ | ----------- | -------- |
| A00    | doc/config              | none         | none        | ✅       |
| A01    | use-case/domínio/helper | unit         | unit        | ✅       |
| A02    | migração                | integration  | integration | ✅       |
| A03    | migração                | integration  | integration | ✅       |
| A04    | repositório             | integration  | integration | ✅       |
| A05    | repositório             | integration  | integration | ✅       |
| A06    | repositório             | integration  | integration | ✅       |
| A07    | use-case/domínio/helper | unit         | unit        | ✅       |
| A08    | use-case/domínio/helper | unit         | unit        | ✅       |
| A09    | use-case/domínio/helper | unit         | unit        | ✅       |
| A10    | repositório             | integration  | integration | ✅       |
| A11    | use-case/domínio/helper | unit         | integration | ✅       |
| A12    | endpoint                | integration  | integration | ✅       |
| A13    | endpoint                | integration  | integration | ✅       |
| A14    | repositório             | integration  | integration | ✅       |
| A15    | endpoint                | integration  | integration | ✅       |
| A16    | endpoint                | integration  | integration | ✅       |
| A17    | endpoint                | integration  | integration | ✅       |
| A18    | seed                    | integration  | integration | ✅       |
| A19    | endpoint                | integration  | integration | ✅       |
| A20    | migração                | integration  | integration | ✅       |
| A21    | repositório             | integration  | integration | ✅       |
| A22    | migração                | integration  | integration | ✅       |
| A23    | repositório             | integration  | integration | ✅       |
| A24    | endpoint                | integration  | integration | ✅       |
| A25    | endpoint                | integration  | integration | ✅       |
| A26    | endpoint                | integration  | integration | ✅       |
| A27    | endpoint                | integration  | integration | ✅       |
| A28    | use-case/domínio/helper | unit         | integration | ✅       |
| A29    | endpoint                | integration  | integration | ✅       |
| A30    | use-case/domínio/helper | unit         | integration | ✅       |
| A31    | doc/config              | none         | none        | ✅       |
| C01    | cliente/doc             | none         | none        | ✅       |
| C02    | cliente/doc             | none         | none        | ✅       |
| C03    | cliente/doc             | none         | none        | ✅       |
| C04    | cliente/doc             | none         | none        | ✅       |
| C05    | cliente/doc             | none         | none        | ✅       |
| C06    | cliente/doc             | none         | none        | ✅       |
| C07    | cliente/doc             | none         | none        | ✅       |
| C08    | cliente/doc             | none         | none        | ✅       |
| C09    | cliente/doc             | none         | none        | ✅       |
| C10    | cliente/doc             | none         | none        | ✅       |
| C11    | cliente/doc             | none         | none        | ✅       |
| C12    | cliente/doc             | none         | none        | ✅       |
| R01    | cliente/doc             | none         | none        | ✅       |
| A32    | migração                | integration  | integration | ✅       |
| A33    | repositório             | integration  | integration | ✅       |
| A34    | endpoint                | integration  | integration | ✅       |
| A35    | endpoint                | integration  | integration | ✅       |
| A36    | endpoint                | integration  | integration | ✅       |
| A37    | endpoint                | integration  | integration | ✅       |
| A38    | use-case/domínio/helper | unit         | integration | ✅       |
| A39    | migração                | integration  | integration | ✅       |
| A40    | seed                    | integration  | integration | ✅       |
| A41    | repositório             | integration  | integration | ✅       |
| A42    | repositório             | integration  | integration | ✅       |
| A43    | use-case/domínio/helper | unit         | integration | ✅       |
| A44    | repositório             | integration  | integration | ✅       |
| A45    | use-case/domínio/helper | unit         | unit        | ✅       |
| A46    | use-case/domínio/helper | unit         | unit        | ✅       |
| A47    | endpoint                | integration  | integration | ✅       |
| A48    | endpoint                | integration  | integration | ✅       |
| A49    | endpoint                | integration  | integration | ✅       |
| A50    | endpoint                | integration  | integration | ✅       |
| A51    | endpoint                | integration  | integration | ✅       |
| A52    | repositório             | integration  | integration | ✅       |
| A53    | endpoint                | integration  | integration | ✅       |
| A54    | endpoint                | integration  | integration | ✅       |
| A55    | migração                | integration  | integration | ✅       |
| C13    | cliente/doc             | none         | none        | ✅       |
| C14    | cliente/doc             | none         | none        | ✅       |
| C15    | cliente/doc             | none         | none        | ✅       |
| C16    | cliente/doc             | none         | none        | ✅       |
| C17    | cliente/doc             | none         | none        | ✅       |
| C18    | cliente/doc             | none         | none        | ✅       |
| R02    | cliente/doc             | none         | none        | ✅       |
| A56    | migração                | integration  | integration | ✅       |
| A57    | migração                | integration  | integration | ✅       |
| A58    | repositório             | integration  | integration | ✅       |
| A59    | use-case/domínio/helper | unit         | integration | ✅       |
| A60    | endpoint                | integration  | integration | ✅       |
| A61    | repositório             | integration  | integration | ✅       |
| A62    | repositório             | integration  | integration | ✅       |
| A63    | repositório             | integration  | integration | ✅       |
| A64    | endpoint                | integration  | integration | ✅       |
| A65    | use-case/domínio/helper | unit         | unit        | ✅       |
| A66    | use-case/domínio/helper | unit         | unit        | ✅       |
| A67    | endpoint                | integration  | integration | ✅       |
| A68    | endpoint                | integration  | integration | ✅       |
| A69    | endpoint                | integration  | integration | ✅       |
| A70    | endpoint                | integration  | integration | ✅       |
| A71    | use-case/domínio/helper | unit         | integration | ✅       |
| A72    | endpoint                | integration  | integration | ✅       |
| A73    | endpoint                | integration  | integration | ✅       |
| A74    | endpoint                | integration  | integration | ✅       |
| A75    | endpoint                | integration  | integration | ✅       |
| A76    | endpoint                | integration  | integration | ✅       |
| C19    | cliente/doc             | none         | none        | ✅       |
| C20    | cliente/doc             | none         | none        | ✅       |
| C21    | cliente/doc             | none         | none        | ✅       |
| C22    | cliente/doc             | none         | none        | ✅       |
| C23    | cliente/doc             | none         | none        | ✅       |
| R03    | cliente/doc             | none         | none        | ✅       |
| A77    | migração                | integration  | integration | ✅       |
| A78    | use-case/domínio/helper | unit         | integration | ✅       |
| A79    | repositório             | integration  | integration | ✅       |
| A80    | endpoint                | integration  | integration | ✅       |
| A81    | endpoint                | integration  | integration | ✅       |
| A82    | endpoint                | integration  | integration | ✅       |
| A83    | endpoint                | integration  | integration | ✅       |
| A84    | endpoint                | integration  | integration | ✅       |
| A85    | use-case/domínio/helper | unit         | integration | ✅       |
| A86    | endpoint                | integration  | integration | ✅       |
| A87    | endpoint                | integration  | integration | ✅       |
| A88    | endpoint                | integration  | integration | ✅       |
| A89    | endpoint                | integration  | integration | ✅       |
| A90    | use-case/domínio/helper | unit         | integration | ✅       |
| C24    | cliente/doc             | none         | none        | ✅       |
| C25    | cliente/doc             | none         | none        | ✅       |
| C26    | cliente/doc             | none         | none        | ✅       |
| C27    | cliente/doc             | none         | none        | ✅       |
| C28    | cliente/doc             | none         | none        | ✅       |
| R04    | cliente/doc             | none         | none        | ✅       |
