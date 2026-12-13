# PLAN — API e integração do Nortly Admin

Data: 24/10/2026. Estado: rascunho para aprovação. Referência: [SPEC](spec.md), [contratos](contracts.md), [tarefas](tasks.md), [impacto no web do aluno](web-impact.md).

Base lida: API `1495164`, web/Admin `4ecf51c`. Os fatos citados abaixo foram conferidos no código da API e do Admin nesta data.

## 1. Visão geral

O Admin continua sendo um segundo cliente da mesma API NestJS. Nada de outro backend.

- Controllers administrativos ficam em `/admin/*`.
- Regras e escritas ficam nos módulos donos (`mentorship`, `content`, `trail`, `community`, `auth`, `account`), consumidos pelo `index.ts`.
- A sessão administrativa é separada da sessão do aluno: outro cookie, outra tabela, outro guard.
- Cada mutação crítica grava a alteração, o evento de auditoria e a intenção de notificação na mesma transação.

```mermaid
graph LR
  A[Admin SPA<br/>nortly-web/admin] -- cookie nortly_admin_session<br/>x-admin-csrf --> P[/api/admin/*/]
  W[Web do aluno] -- cookie nortly_access --> S[/api/*/]
  P --> SG[StaffGuard]
  S --> AG[AuthGuard]
  SG --> AC[admin controllers]
  AC --> UC[use-cases admin]
  UC --> M[mentorship / content / trail / community / auth / account / settings]
  UC --> AU[audit: AuditTrail + IdempotencyLedger]
  UC --> N[notifications: Notifier]
  UC --> MO[mail: MailOutbox]
  J[jobs] --> MO
  J --> AU
  J --> MD[moderation: purge de evidência]
```

## 2. Desvios e escolhas de implementação que precisam de aprovação

| ID  | Escolha                                                                                             | Motivo                                                                                                                                               | Efeito na SPEC                                                                                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P01 | Sessão administrativa **opaca no banco**, sem JWT e sem refresh                                     | D03 (30 min parado, 8 h no total) e INT-03 (revogação na próxima chamada) exigem consulta ao banco em toda requisição. Com isso o JWT não traz ganho | INT-01 fala em "refresh compartilhado". No Admin, 401 encerra a sessão e leva para a entrada. Não existe refresh                                                               |
| P02 | Atividade humana sinalizada pelo cliente com o header `x-admin-activity: 1`                         | O servidor não distingue clique de polling. Consultas automáticas (`refetchInterval`) não mandam o header. Mutações sempre contam                    | Torna D03 verificável                                                                                                                                                          |
| P03 | Cookie `SameSite=Strict` + verificação de `Origin` + token CSRF por sessão no header `x-admin-csrf` | INT-02 pede origem autorizada e CSRF                                                                                                                 | Pressupõe Admin e API no mesmo site registrável (ex.: `admin.nortly.com.br` e `api.nortly.com.br`). Se não for, vira `SameSite=None` e o token CSRF passa a ser a única defesa |
| P04 | TOTP implementado no próprio código (RFC 6238, `node:crypto`), segredo cifrado com AES-256-GCM      | Evita dependência nova para 40 linhas testáveis com os vetores da RFC                                                                                | Nenhum                                                                                                                                                                         |
| P05 | `StaffMember` independente de `User`                                                                | Equipe não é aluno. `User.role=admin` fica no banco, mas deixa de dar acesso (D01)                                                                   | Nenhum. O enum `Role` não é removido (migração só aditiva)                                                                                                                     |
| P06 | Sanções de conta ficam no módulo `auth`                                                             | `AuthGuard`, login, OAuth e refresh precisam ler sanção. `account` já depende de `auth`, então pôr em `account` criaria ciclo                        | Nenhum                                                                                                                                                                         |
| P07 | Partner fica no módulo `content`                                                                    | A projeção de materiais precisa filtrar parceiro pausado na mesma consulta                                                                           | Nenhum                                                                                                                                                                         |
| P08 | Notificação de decisão sai na hora. Desfazer envia uma segunda notificação ("voltou para análise")  | Segurar o envio até o fim da janela de 10 min exigiria uma rotina nova                                                                               | Nenhum                                                                                                                                                                         |
| P09 | Indisponibilidade por flag responde `403 feature_disabled`                                          | Segue o padrão do `403 ai_limit_reached`. Respostas 5xx têm a mensagem trocada pelo filtro                                                           | Define a "indisponibilidade estruturada" de INT-11                                                                                                                             |
| P10 | QR do TOTP gerado no cliente com a lib `qrcode`                                                     | A API devolve só a URI `otpauth://`. Versão exata a confirmar ao instalar                                                                            | Nenhum                                                                                                                                                                         |

## 3. Módulos da API

### 3.1 Módulos novos

| Módulo       | Responsabilidade                                                              | Exporta pelo `index.ts`                                                | Depende de              |
| ------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------- |
| `audit`      | Eventos imutáveis, chave de idempotência, consulta de auditoria               | `AuditTrail`, `IdempotencyLedger`, tipos                               | —                       |
| `staff`      | Equipe, identidade Google, sessão administrativa, MFA, convites, `StaffGuard` | `StaffModule`, `StaffDirectory`, `STAFF_*` tokens, tipos de capacidade | `auth`, `audit`, `mail` |
| `moderation` | Casos de denúncia, agrupamento, evidência e prazos                            | `ModerationCases`, tipos                                               | —                       |
| `settings`   | Flags de capacidade e aviso global                                            | `FeatureFlags`, `GlobalNotices`                                        | —                       |

### 3.2 Módulos alterados

| Módulo          | Mudança                                                                                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `common`        | `@Staff(capability, options?)`, tipo `StaffCapability`, chave CLS `staff`, helper de cursor                                                               |
| `auth`          | `AuthGuard` ignora rotas `@Staff`. `AccountAccess` (sanções) em guard, login, OAuth e refresh. Autorização OAuth parametrizada por fluxo (aluno ou admin) |
| `mail`          | `MailOutbox` (fila transacional) + use-case de entrega                                                                                                    |
| `mentorship`    | Histórico de candidaturas, versão, decisões com motivo e checklist, desfazer. Decisões de proposta com mensagem. `GET /mentorship` ganha `decisionReason` |
| `notifications` | Novo `NotificationKind` `mentorship`                                                                                                                      |
| `content`       | Revisões do catálogo, rascunhos, publicação, parceiros                                                                                                    |
| `trail`         | Matrícula fixada na revisão. Recomendação ocultável. Denúncia de recomendação abre caso                                                                   |
| `onboarding`    | Matrícula usa a revisão vigente                                                                                                                           |
| `community`     | Denúncia abre caso. `ContentRemoval` (post, resposta, sala). `Reply.removedAt`                                                                            |
| `rooms`         | Sala removida pela moderação. Flag de criação                                                                                                             |
| `ai-tools`      | Flags de análise de currículo e entrevista                                                                                                                |
| `account`       | `AccountClosure` extraído do `DeleteAccountUseCase` e exportado                                                                                           |
| `admin`         | Controllers e use-cases administrativos de todas as áreas                                                                                                 |
| `jobs`          | Rotinas novas: entrega de e-mail, expurgo de evidência, retenção de auditoria, limpeza de idempotência e de sessões                                       |

### 3.3 Dependências novas (sem ciclo)

- `staff` → `auth`, `audit`, `mail`
- `community` → + `moderation`; `trail` → + `moderation`
- `ai-tools` → + `settings`; `rooms` → + `settings`
- `admin` → `staff`, `audit`, `mentorship`, `content`, `trail`, `community`, `moderation`, `auth`, `account`, `settings`, `notifications`, `billing`, `profile`
- `jobs` → + `mail`, `moderation`, `audit`, `staff`

Ninguém depende de `admin`. `audit`, `moderation` e `settings` não dependem de nenhum módulo.

## 4. Sessão administrativa (INT-01 a INT-04)

### 4.1 Fluxo de entrada

```mermaid
sequenceDiagram
  participant B as Admin SPA
  participant A as API
  participant G as Google
  B->>A: GET /admin/auth/google/start[?invite=token]
  A-->>B: 302 Google + cookie nortly_admin_oauth (Lax, 10 min)
  B->>G: consentimento
  G-->>A: GET /admin/auth/google/callback?code&state
  A->>A: valida state/PKCE/nonce e email_verified
  A->>A: membro ativo ou convite válido? senão nega
  A-->>B: 302 ADMIN_URL/entrar/segundo-fator + cookie nortly_admin_session (stage mfa_pending)
  B->>A: GET /admin/auth/session
  A-->>B: { stage: 'mfa_enrollment' | 'mfa_challenge', csrfToken }
  B->>A: POST /admin/auth/mfa/(enrollment/confirm | challenge | recovery)
  A-->>B: novo cookie (token rotacionado), stage active
```

- O fluxo Google reaproveita `OAuthAuthorizationProvider` do `auth`. A tarefa A07 parametriza `begin`/`complete` com `{ redirectUri, stateCookieName }`, sem mudar o fluxo do aluno.
- Callback com conta desconhecida: `302 {ADMIN_URL}/entrar?erro=acesso_negado`. Nenhum dado de existência vaza.
- Primeira entrada de um membro criado pelo bootstrap ou por convite: grava `googleSubject`. Depois disso a identidade é casada pelo `subject`, e o e-mail só serve para conferência.
- O token da sessão é rotacionado quando o MFA é confirmado (evita fixação de sessão).

### 4.2 Sessão

- Cookie `nortly_admin_session`: `HttpOnly`, `SameSite=Strict`, `Secure` conforme `AUTH_COOKIE_SECURE`, `Path=ADMIN_COOKIE_PATH` (padrão `/admin`; `.env.example` local `/api/admin`, pelo mesmo motivo do refresh do aluno).
- Linha `StaffSession` com `tokenHash` (sha256), `stage` (`mfa_pending` | `active`), `createdAt`, `lastActivityAt`, `absoluteExpiresAt` (+8 h), `mfaVerifiedAt`, `mfaFailures`, `csrfTokenHash`, `revokedAt`.
- O `StaffGuard` recusa com 401 `admin_session_expired` quando:
  - passaram 30 min de `lastActivityAt`;
  - passou `absoluteExpiresAt`;
  - a sessão foi revogada;
  - o membro não está `active`.
- `lastActivityAt` só avança em mutação ou em requisição com `x-admin-activity: 1` (P02). A gravação é limitada a uma por minuto.
- `mfaFailures >= 5` revoga a sessão. É preciso refazer o Google.
- Logout revoga a linha e limpa o cookie, mesmo que a sessão já tenha expirado.

### 4.3 Guard e capacidades

- `@Staff(capability, { recentMfa?: boolean, stage?: 'mfa_pending' })` em `src/common/staff.decorator.ts` grava metadados. `AuthGuard` passa direto nessas rotas e não define principal de aluno.
- `StaffGuard` (APP_GUARD, depois do `RolesGuard`), em toda rota `@Staff`:
  1. lê o cookie e busca a sessão com o membro (uma consulta);
  2. confere expiração e estágio;
  3. em método não-GET, confere `Origin` ∈ `ADMIN_ORIGINS` e `x-admin-csrf`;
  4. confere a capacidade na matriz;
  5. quando `recentMfa`, exige `mfaVerifiedAt` com menos de 10 min (`403 recent_mfa_required`);
  6. grava `StaffPrincipal { memberId, role, sessionId }` no CLS.
- A matriz de capacidades fica em `staff/domain/capabilities.ts` e espelha a tabela da SPEC: `overview.read`, `mentorship.decide`, `trail-proposal.decide`, `catalog.edit`, `case.decide`, `case.suspend`, `account.manage`, `account.destroy`, `settings.manage`, `team.manage`, `audit.read`.
- As três rotas legadas (`GET /admin/reviews` e as duas decisões) passam a usar `@Staff` e perdem `@Roles('admin')` (INT-03).

### 4.4 MFA

- `staff/domain/totp.ts`: HMAC-SHA1, passo de 30 s, 6 dígitos, janela ±1, testado com os vetores da RFC 6238.
- O segredo de 20 bytes é cifrado com AES-256-GCM e chave `ADMIN_MFA_ENCRYPTION_KEY` (64 hex). Formato: `iv.tag.ciphertext` em base64url.
- `StaffMfa.lastUsedStep` impede reusar o mesmo código.
- Matrícula: `POST /admin/auth/mfa/enrollment` devolve `otpauthUri` (o segredo fica pendente na sessão). `POST .../confirm {code}` ativa o fator e devolve 10 códigos de recuperação, mostrados uma única vez e guardados como sha256.
- Recuperação: um código consome uma linha, revoga as outras sessões do membro e força nova matrícula.
- Reset assistido (INT-13): outro Fundador com MFA recente apaga o fator e revoga as sessões do membro.

### 4.5 Bootstrap

- `src/database/seed-founder.ts` (categoria `seed`, permitida em produção, roda compilado): `node dist/database/seed-founder.js --email <e> --name <n>`.
- Idempotente: se já existe um Fundador ativo com o e-mail, não faz nada. Grava o evento `staff.bootstrapped` com ator nulo.
- `--reset-mfa --email <e>` é a recuperação excepcional quando não há outro Fundador. Também é auditado e documentado no README da API.

## 5. Auditoria, idempotência e concorrência (INT-05)

- `AuditTrail.record(tx, entry)`: `{ actorId | null, actorRole, action, targetType, targetId, reason?, before?, after?, requestId, at }`. `before`/`after` levam só estado e versão, nunca conteúdo privado.
- Não existe update nem delete de evento pela API. A rotina `audit-retention` apaga eventos com mais de 365 dias (D11).
- Toda mutação administrativa exige o header `Idempotency-Key` (8–64 chars). `IdempotencyLedger.run(tx, { memberId, key, scope, payloadHash }, fn)`:
  - `lockFor(tx, 'idem:<member>:<key>')`;
  - mesma chave e mesmo payload devolve a resposta guardada;
  - payload diferente responde `409 idempotency_conflict`;
  - a resposta fica guardada 24 h e a limpeza é feita por rotina.
- Concorrência: cada entidade decidível ganha `version Int`. A decisão faz `updateMany where { id, version, status }`. Zero linhas afetadas responde `409 stale_version` com `details: { currentVersion, status }`.
- Desfazer: `POST .../undo { decisionId }` dentro de 10 min. Só funciona se a versão atual ainda for a que a decisão produziu. Grava uma decisão de compensação ligada à original e o evento de auditoria. Banimento, exclusão e publicação não usam desfazer.
- Notificações in-app continuam pelo `Notifier.notify(tx, ...)` (a gravação é a intenção) e o push vai depois do commit. E-mail (convites) vai pelo `MailOutbox`, com estado `pending | sent | failed`, tentativas e último erro.

## 6. Modelos de dados

Todas as migrações só acrescentam. Colunas novas obrigatórias entram nulas ou com default, recebem backfill e só ficam `NOT NULL` numa migração posterior, depois que o código novo estiver no ar (INT-16).

### 6.1 Equipe e sessão

```prisma
enum StaffRole { founder reviewer }
enum StaffStatus { active revoked }
enum StaffSessionStage { mfa_pending active }

model StaffMember {
  id            String      @id
  email         String      @unique
  name          String
  role          StaffRole
  status        StaffStatus
  googleSubject String?     @unique @map("google_subject")
  createdAt     DateTime
  revokedAt     DateTime?
}

model StaffMfa {
  memberId      String    @id
  secret        String
  pendingSecret String?
  enrolledAt    DateTime?
  lastUsedStep  BigInt?
}

model StaffRecoveryCode {
  id       String    @id
  memberId String
  codeHash String    @unique
  usedAt   DateTime?
}

model StaffSession {
  id                String            @id
  memberId          String
  tokenHash         String            @unique
  csrfTokenHash     String
  stage             StaffSessionStage
  mfaFailures       Int               @default(0)
  mfaVerifiedAt     DateTime?
  lastActivityAt    DateTime
  absoluteExpiresAt DateTime
  createdAt         DateTime
  revokedAt         DateTime?
}

model StaffInvite {
  id         String    @id
  email      String
  role       StaffRole
  tokenHash  String    @unique
  createdBy  String
  createdAt  DateTime
  expiresAt  DateTime
  acceptedAt DateTime?
  revokedAt  DateTime?
}
```

### 6.2 Auditoria, idempotência e e-mail

```prisma
model AuditEvent {
  id         String   @id
  actorId    String?
  actorRole  String?
  action     String
  targetType String
  targetId   String
  reason     String?
  before     Json?
  after      Json?
  requestId  String?
  at         DateTime
  @@index([targetType, targetId, at])
  @@index([at])
}

model IdempotencyRecord {
  memberId    String
  key         String
  scope       String
  payloadHash String
  response    Json
  createdAt   DateTime
  @@id([memberId, key])
}

enum OutboxStatus { pending sent failed }

model MailOutbox {
  id        String       @id
  to        String
  subject   String
  text      String
  status    OutboxStatus
  attempts  Int          @default(0)
  lastError String?
  createdAt DateTime
  sentAt    DateTime?
}
```

### 6.3 Mentoria

- `Mentorship` ganha `version Int @default(1)` e `currentApplicationId String?`. A linha atual continua existindo para não quebrar `GET /mentorship`.
- `MentorshipApplication { id, userId, jobTitle, reason, linkedinUrl, submittedAt, status, decidedAt? }`: uma linha por envio. O backfill cria uma por `Mentorship` existente.
- `MentorshipDecision { id, userId, applicationId, decision (verified|refused|undo), reason?, checklist Json, actorId, resultingVersion, compensatesId?, decidedAt }`.
- `MentorTrail` ganha `version Int @default(1)`. `MentorTrailDecision { id, trailId, decision (approved|adjust|refused|undo), message?, actorId, resultingVersion, compensatesId?, decidedAt }`.
- `NotificationKind` ganha `mentorship`.

### 6.4 Catálogo com revisões (D07)

```prisma
enum CatalogRevisionStatus { published superseded }

model CatalogRevision {
  id                  String   @id
  careerId            String
  number              Int
  summary             String
  dayToDay            String[]
  totalStages         Int
  status              CatalogRevisionStatus
  basedOnRevisionId   String?
  sourceMentorTrailId String?
  publishedBy         String?
  publishedAt         DateTime
  @@unique([careerId, number])
}

model CatalogDraft {
  id                  String   @id
  careerId            String
  basedOnRevisionId   String?
  sourceMentorTrailId String?  @unique
  content             Json
  version             Int      @default(1)
  createdBy           String
  updatedBy           String
  createdAt           DateTime
  updatedAt           DateTime
  discardedAt         DateTime?
}
```

- `Career` ganha `currentRevisionId String?`. `name`, `position` e `published` continuam globais. `summary`, `dayToDay` e `totalStages` passam a ser lidos da revisão. As colunas atuais ficam e são mantidas iguais à revisão vigente até a migração de contração.
- `Stage` ganha `revisionId String?`. O unique `(careerId, index)` vira `(revisionId, index)`, numa migração com backfill antes da troca do índice.
- `TrailEnrollment` ganha `revisionId String?`, preenchido no backfill com a revisão 1 da carreira.
- Backfill (migração SQL): para cada carreira com etapas, cria a revisão 1 com `summary`/`dayToDay`/`totalStages` atuais, liga `Stage.revisionId`, `TrailEnrollment.revisionId` e `Career.currentRevisionId`.
- Publicar materializa o rascunho em linhas novas de `Stage`/`Task`/`Question`/`QuestionOption`/`Material`/`Certification`/`StageRecommendation`, com ids novos e `revisionId` novo. As linhas antigas nunca são alteradas nem apagadas, então `TaskAttempt` (cascade em `Task`) fica a salvo.
- O documento do rascunho (`CareerDraftDocument`, zod em `content/dtos/`) espelha a árvore com `originId` opcional por nó, para rastrear de onde veio cada item.
- Regras de publicação (`content/domain/publishable.ts`), conferidas contra o seed atual (todas as tarefas têm XP 30–60 e 3 perguntas com 3 alternativas):
  - de 1 a 12 etapas;
  - de 1 a 8 tarefas por etapa;
  - XP de 30 a 60 por tarefa;
  - exatamente 3 perguntas por tarefa;
  - de 2 a 5 alternativas por pergunta, com exatamente uma correta;
  - textos obrigatórios e limites de tamanho;
  - URLs `https`;
  - `totalStages` igual ao número de etapas.
- Leitores que mudam: `PrismaContentRepository` (`findCareer` por revisão), `Trails.load` (usa `enrollment.revisionId`), `GetTrailCompletion` (deixa de exigir `career.published`), `OnboardingWriter` (matricula na revisão vigente), `PrismaMentorDirectoryRepository` (só recomendações da revisão vigente), `submit-mentor-trail` e `create-room` (sem mudança: continuam olhando `published`).
- Despublicar põe `Career.published=false`. Novas matrículas e a lista do onboarding param; quem já está matriculado continua na sua revisão.

### 6.5 Moderação e sanções

```prisma
enum CaseStatus { open resolved }
enum CaseTarget { post reply room member recommendation }
enum CaseResolution { ignored removed suspended }

model ModerationCase {
  id             String          @id
  targetType     CaseTarget
  targetId       String
  authorId       String?
  status         CaseStatus
  resolution     CaseResolution?
  reportCount    Int
  reasons        Json
  evidence       Json?
  openedAt       DateTime
  dueAt          DateTime
  resolvedAt     DateTime?
  evidencePurgedAt DateTime?
  version        Int             @default(1)
}

model ModerationCaseDecision {
  id               String   @id
  caseId           String
  action           String
  reason           String
  actorId          String
  resultingVersion Int
  compensatesId    String?
  sanctionId       String?
  decidedAt        DateTime
}

enum SanctionKind { suspension ban }

model AccountSanction {
  id        String       @id
  userId    String
  kind      SanctionKind
  reason    String
  caseId    String?
  startsAt  DateTime
  endsAt    DateTime?
  createdBy String
  liftedAt  DateTime?
  liftedBy  String?
}
```

- `User` ganha `adminVersion Int @default(1)`, incrementado a cada sanção, levantamento ou fechamento administrativo (controle de concorrência das ações de conta).
- Índice parcial único em SQL: `ModerationCase(targetType, targetId) WHERE status = 'open'`. Garante um caso aberto por alvo.
- `Reply.removedAt`, `StageRecommendation.hiddenAt` e `StudyRoom.removedAt` (nulos).
- `evidence`: autor, trecho de até 1000 caracteres e data. O expurgo acontece 30 dias após a resolução e no fechamento da conta do autor (`ModerationCases.forgetAuthor`).
- `dueAt = openedAt + 48 h` (D05). Nova denúncia no mesmo caso soma `reportCount` e `reasons`, mas não mexe no prazo.
- Estado de acesso (`AccountAccess.state`) é calculado na hora:
  - `closed`, se `closedAt` está preenchido;
  - `banned`, se há banimento ativo;
  - `suspended`, se há suspensão com `startsAt ≤ now < endsAt` e `liftedAt` nulo;
  - `open`, nos demais casos.

  O relógio do servidor decide quando a suspensão acaba, sem depender de rotina.

- `AuthGuard`, login, OAuth e refresh respondem `403 account_suspended` (com `details.until`) ou `403 account_banned`. Banir e suspender revogam os refresh tokens.

### 6.6 Configurações

```prisma
enum FeatureFlagKey { resume_analysis interview room_creation }

model FeatureFlag {
  key       FeatureFlagKey @id
  enabled   Boolean
  version   Int            @default(1)
  updatedAt DateTime
  updatedBy String?
}

model Partner {
  id        String   @id
  name      String
  url       String
  active    Boolean
  version   Int      @default(1)
  createdAt DateTime
  updatedAt DateTime
}

enum NoticeStatus { draft published retired }

model GlobalNotice {
  id          String       @id
  title       String
  text        String
  status      NoticeStatus
  version     Int          @default(1)
  createdBy   String
  createdAt   DateTime
  publishedAt DateTime?
  retiredAt   DateTime?
}
```

- A migração insere as 3 flags ligadas.
- `Material` ganha `partnerId String?`. Material ligado a parceiro pausado sai da projeção de recursos. O schema do aluno não muda.
- Índice parcial único: `GlobalNotice WHERE status = 'published'`.

## 7. Cliente Admin

| Área            | Arquivos                                                                | Mudança                                                                                                                                                                                                                                                        |
| --------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ambiente        | `admin/src/shared/lib/env.ts` (novo), `admin/vite.config.ts`            | `VITE_API_URL` (padrão `/api`) e `VITE_API_MOCK`. Proxy `/api` → `http://127.0.0.1:3333` removendo o prefixo                                                                                                                                                   |
| Transporte      | `admin/src/shared/lib/http.ts`                                          | `baseURL = ${apiUrl}/admin`. Headers `x-admin-csrf`, `x-admin-activity` (exceto polling) e `Idempotency-Key` (gerado por tentativa de mutação, reutilizado no retry). `x-admin-scenario` só com mock. 401 dispara `nortly-admin-session-expired` (sem refresh) |
| Disponibilidade | `admin/src/app/main.tsx`, `admin/src/shared/lib/integrations.ts` (novo) | O roteador monta também com mock desligado. Rotas de áreas ainda não integradas mostram "Indisponível". `/` leva à primeira área integrada                                                                                                                     |
| Sessão          | `features/auth`                                                         | Sessão real com `stage` e `csrfToken`. Botão Google redireciona para `/api/admin/auth/google/start`. Telas de matrícula (QR), desafio, recuperação e confirmação recente. Remove o seletor de papel e o e-mail fixo                                            |
| Áreas           | `features/{mentors,trails,moderation,users,settings,team,overview}`     | Services e schemas nos contratos novos, filtros e cursor no servidor, 403/409/422 distintos, formulário preservado após 409                                                                                                                                    |
| Mocks           | `admin/src/mocks/*`                                                     | Handlers passam a seguir os contratos novos, área por área, para o modo preview continuar funcionando                                                                                                                                                          |

Query keys passam a ter um prefixo único `['admin', area, ...params]` (hoje há `admin-*` e `['admin', ...]` misturados). Logout e expiração fazem `queryClient.clear()`.

## 8. Ambiente e liberação

| Variável                    | Onde  | Uso                                                                      |
| --------------------------- | ----- | ------------------------------------------------------------------------ |
| `ADMIN_URL`                 | API   | Destino do retorno OAuth e links de convite                              |
| `ADMIN_ORIGINS`             | API   | Origens aceitas no `Origin` das mutações. Também entram em `CORS_ORIGIN` |
| `ADMIN_COOKIE_PATH`         | API   | Path dos cookies do Admin                                                |
| `ADMIN_GOOGLE_REDIRECT_URI` | API   | Callback registrado no mesmo cliente Google                              |
| `ADMIN_MFA_ENCRYPTION_KEY`  | API   | Chave AES-256-GCM (64 hex). Obrigatória em produção                      |
| `VITE_API_URL`              | Admin | Base da API                                                              |

Ordem de liberação de cada marco:

1. Migração de expansão.
2. API nova.
3. Admin.
4. Migração de contração, quando houver.
5. Tarefas do web do aluno marcadas como pré-requisito em [web-impact.md](web-impact.md). O kind `mentorship` precisa estar aceito no web antes de a API emitir.

O pipeline do `dist-admin` é separado do `amplify.yml` atual, que publica só `dist`.

## 9. Testes

- API: cada use-case com teste unitário de fakes (`test/*-setup.ts`). Cada endpoint com teste de integração em `*.int.test.ts`, cobrindo:
  - acesso negado (anônimo, aluno, Revisor onde só Fundador pode, sessão `mfa_pending`, membro revogado, sessão expirada);
  - 409 de versão e de idempotência;
  - evento de auditoria gravado.
- Gate da API: `npm run check`.
- Helpers novos de teste: `test/staff.ts` (`founderAgent`, `reviewerAgent`, `staffSession` com MFA já confirmado, código TOTP para um relógio dado) e `test/staff-setup.ts` (fakes).
- Admin e web do aluno: sem suíte automatizada (política atual). Gate: `npm run check:admin` e `npm run check`, mais navegação real com mock desligado.

## 10. Riscos

| Risco                                                                            | Mitigação                                                                                                                                                                       |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Revisões de catálogo tocam `content`, `trail`, `onboarding`, `community` e seeds | Marco 2 começa por uma migração de expansão e por leitores compatíveis. Teste de integração prova que uma matrícula antiga continua na revisão 1 depois de publicar a revisão 2 |
| Web do aluno quebra com o kind `mentorship`                                      | W-01 é pré-requisito de produção da tarefa A23 (primeira emissão do kind)                                                                                                       |
| Cache de conta no `AuthGuard` (backlog) quebraria INT-03 e a sanção imediata     | O backlog precisa registrar que o cache não vale para sanções nem para rotas `@Staff`. Tarefa A00                                                                               |
| Provedor de e-mail real ainda não escolhido (D12)                                | Convites (Marco 4) ficam bloqueados até existir um `Mailer` real. O outbox registra `failed` com o `LogMailer` em produção                                                      |
| SameSite entre domínios diferentes                                               | Confirmar os domínios de produção antes do Marco 1 (P03)                                                                                                                        |
