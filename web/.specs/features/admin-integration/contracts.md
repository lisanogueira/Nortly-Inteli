# Contratos — API administrativa do Nortly

Data: 24/10/2026. Estado: rascunho para aprovação, junto com o [PLAN](plan.md).

## Convenções

- Todos os caminhos são relativos à API. Localmente o Admin chama `/api/admin/...`, e o proxy do Vite remove `/api`.
- Datas em ISO 8601 UTC. Ids em ULID minúsculo, exceto ids legados do catálogo (slugs).
- Erros seguem sempre `{ code, message, details? }`.
- Toda rota `/admin/*`, exceto `google/start` e `google/callback`, exige o cookie `nortly_admin_session`.
- Toda rota não-GET exige:
  - `Origin` dentro de `ADMIN_ORIGINS`;
  - o header `x-admin-csrf`;
  - o header `Idempotency-Key` (8–64 caracteres `[A-Za-z0-9_-]`), quando a rota estiver marcada com **I**.
- Mutações respondem com o recurso atualizado e o `version` novo.
- Listas usam `?cursor=&limit=` (`limit` de 1 a 50, padrão 20) e respondem `{ items, nextCursor: string | null }`. O cursor é opaco.

### Erros comuns

| Status | `code`                                 | Quando                                                                              |
| ------ | -------------------------------------- | ----------------------------------------------------------------------------------- |
| 401    | `admin_session_expired`                | Sem sessão, sessão expirada por inatividade ou duração, revogada ou membro revogado |
| 403    | `mfa_required`                         | Sessão em `mfa_pending` numa rota operacional                                       |
| 403    | `forbidden`                            | Capacidade ausente para o papel                                                     |
| 403    | `recent_mfa_required`                  | Ação crítica sem MFA nos últimos 10 min                                             |
| 403    | `origin_not_allowed` / `csrf_invalid`  | Mutação sem origem permitida ou com token CSRF errado                               |
| 404    | `<recurso>_not_found`                  | Inexistente ou fora do alcance do papel (sem distinguir os dois casos)              |
| 409    | `stale_version`                        | `version` enviada diferente da atual. `details: { currentVersion, status }`         |
| 409    | `idempotency_conflict`                 | Mesma chave com payload diferente                                                   |
| 409    | `undo_expired` / `undo_not_applicable` | Fora dos 10 min ou estado já mudou depois da decisão                                |
| 422    | `invalid_body`                         | Validação zod. `details` traz as issues                                             |
| 422    | `invalid_query`                        | Query de lista inválida (filtro, `limit`, datas ou cursor)                          |
| 422    | `invalid_idempotency_key`              | `Idempotency-Key` ausente ou fora do formato                                        |

### Ajustes feitos na implementação do Marco 1

Valem sobre o texto das seções abaixo.

- **Sessão.**
  - Em `mfa_pending`, `AdminSession.member.role` é `null` e `capabilities` é `[]`.
  - `POST /admin/auth/logout` exige `Origin` permitido quando a sessão ainda é válida, mas não exige CSRF.
- **Novos erros de MFA.**
  - `409 mfa_already_enrolled`: matrícula com fator já ativo.
  - `409 mfa_enrollment_not_started`: confirmação sem `enrollment` antes.
  - `409 mfa_not_enrolled`: desafio ou recuperação sem fator.
  - Código de recuperação errado responde `422 mfa_invalid_code`, como o TOTP.
- **Respostas.** Todas as rotas de MFA e de decisão respondem `200`.
- **Nomes que podem faltar.**
  - `actor.name` pode ser `null` no detalhe de mentoria e na auditoria, quando o ator não tem cadastro na equipe (ex.: o seed).
  - Na auditoria, `actor.role` também pode ser `null`.
  - `target.label` é sempre `null` nesta versão.
- **Mentores.**
  - Sem filtro de `status`, a ordem é `submittedAt` desc e depois `userId`.
  - O cursor carrega o filtro: usar o cursor com outro filtro responde `422 invalid_query`.
  - `retryAvailableAt` aparece mesmo quando a data já passou.
  - Desfazer com `decisionId` desconhecido responde `404 decision_not_found`.
  - A rota legada `POST /admin/mentorships/:userId/decision` passou a ser a do contrato: o corpo antigo `{ decision }` deixou de existir.

As capacidades estão em [PLAN §4.3](plan.md#43-guard-e-capacidades). **R** = Revisor e Fundador; **F** = só Fundador.

## 1. Sessão — `/admin/auth`

| Método e caminho                          | Papel                    | Entrada                    | Saída                                                                                                                        |
| ----------------------------------------- | ------------------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/auth/google/start`            | público                  | `?invite=<token>` opcional | `302` para o Google e cookie `nortly_admin_oauth`. Convite inválido: `302 {ADMIN_URL}/entrar?erro=convite_invalido`          |
| `GET /admin/auth/google/callback`         | público                  | `?code&state&error`        | `302 {ADMIN_URL}/entrar/segundo-fator` e cookie de sessão `mfa_pending`. Recusa: `302 {ADMIN_URL}/entrar?erro=acesso_negado` |
| `GET /admin/auth/session`                 | qualquer estágio         | —                          | `AdminSession` ou `401`                                                                                                      |
| `POST /admin/auth/mfa/enrollment`         | `mfa_pending`, sem fator | —                          | `{ otpauthUri }`                                                                                                             |
| `POST /admin/auth/mfa/enrollment/confirm` | `mfa_pending`, sem fator | `{ code }`                 | `{ session: AdminSession, recoveryCodes: string[10] }`. Rotaciona o cookie                                                   |
| `POST /admin/auth/mfa/challenge`          | `mfa_pending`, com fator | `{ code }`                 | `{ session }`. Rotaciona o cookie. `422 mfa_invalid_code`. A 5ª falha revoga e responde `401`                                |
| `POST /admin/auth/mfa/recovery`           | `mfa_pending`, com fator | `{ recoveryCode }`         | `{ session }`. Revoga as outras sessões e exige nova matrícula (`stage: 'mfa_enrollment'`)                                   |
| `POST /admin/auth/step-up`                | ativo                    | `{ code }`                 | `{ session }` com `recentMfaUntil` renovado                                                                                  |
| `POST /admin/auth/recovery-codes`         | ativo, MFA recente       | —                          | `{ recoveryCodes: string[10] }`. Invalida os anteriores                                                                      |
| `POST /admin/auth/logout`                 | qualquer, idempotente    | —                          | `{ ok: true }` e o cookie limpo, mesmo sem sessão                                                                            |

```ts
interface AdminSession {
  stage: 'mfa_enrollment' | 'mfa_challenge' | 'active';
  member: { id: string; name: string; email: string; role: 'founder' | 'reviewer' };
  capabilities: StaffCapability[];
  csrfToken: string;
  idleExpiresAt: string;
  absoluteExpiresAt: string;
  recentMfaUntil: string | null;
}
```

Durante `mfa_pending`, `member.role` e `capabilities` vêm vazios. O papel só aparece depois do MFA.

## 2. Auditoria — `/admin/audit`

| Método e caminho   | Papel | Entrada                                                    | Saída                                     |
| ------------------ | ----- | ---------------------------------------------------------- | ----------------------------------------- |
| `GET /admin/audit` | F     | `?actorId&action&targetType&targetId&from&to&cursor&limit` | `{ items: AuditEventView[], nextCursor }` |

```ts
interface AuditEventView {
  id: string;
  at: string;
  action: string;
  actor: { id: string; name: string; role: 'founder' | 'reviewer' } | null;
  target: { type: string; id: string; label: string | null };
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}
```

O Revisor só vê histórico dentro do detalhe de um item que pode revisar (campo `history`), com `before`/`after` omitidos.

## 3. Mentores — `/admin/mentorships`

| Método e caminho                                      | Papel | Entrada                                                                                                                          | Saída                                         |
| ----------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `GET /admin/mentorships`                              | R     | `?status=pending\|verified\|refused&q&cursor&limit`. Ordem: `pending` por `dueAt` ascendente, demais por `decidedAt` descendente | `{ items: MentorshipListItem[], nextCursor }` |
| `GET /admin/mentorships/:userId`                      | R     | —                                                                                                                                | `MentorshipDetail`                            |
| `POST /admin/mentorships/:userId/decision` **I**      | R     | `MentorshipDecisionBody`                                                                                                         | `MentorshipDetail`                            |
| `POST /admin/mentorships/:userId/decision/undo` **I** | R     | `{ decisionId, version }`                                                                                                        | `MentorshipDetail`                            |
| `GET /admin/reviews` (legado)                         | R     | —                                                                                                                                | Igual ao atual                                |

```ts
interface MentorshipListItem {
  userId: string;
  name: string;
  email: string;
  jobTitle: string;
  status: 'pending' | 'verified' | 'refused';
  submittedAt: string;
  dueAt: string | null;
  decidedAt: string | null;
  version: number;
}

interface MentorshipDetail extends MentorshipListItem {
  linkedinUrl: string;
  reason: string;
  applications: { id: string; submittedAt: string; status: string; decidedAt: string | null }[];
  decisions: {
    id: string;
    decision: 'verified' | 'refused' | 'undo';
    reason: string | null;
    checklist: MentorChecklist | null;
    actor: { id: string; name: string };
    decidedAt: string;
  }[];
  undo: { decisionId: string; until: string } | null;
  retryAvailableAt: string | null;
}

interface MentorChecklist {
  linkedinMatches: boolean;
  roleConfirmed: boolean;
  motivationAdequate: boolean;
}

type MentorshipDecisionBody =
  | {
      decision: 'verified';
      checklist: MentorChecklist & { linkedinMatches: true; roleConfirmed: true };
      reason?: string;
      version: number;
    }
  | { decision: 'refused'; reason: string; checklist?: MentorChecklist; version: number };
```

- `reason`: de 8 a 500 caracteres, obrigatório na recusa. Não é o mesmo campo que a justificativa da candidatura.
- `dueAt` = `submittedAt` + 5 dias úteis (seg–sex, America/Sao_Paulo, sem feriados).
- Erros: `404 mentorship_not_found`, `409 not_pending`, `409 stale_version`.
- Efeitos:
  - notificação `kind: 'mentorship'` ao aluno;
  - selo e diretório refletem a decisão na hora (são calculados na leitura);
  - evento `mentorship.decided` ou `mentorship.decision_undone`.
- **Aluno** — `GET /mentorship` ganha `decisionReason: string | null`, preenchido só em `refused`. Campo aditivo.

## 4. Propostas de trilha — `/admin/mentor-trails`

| Método e caminho                                         | Papel | Entrada                                                                    | Saída                                                                                                            |
| -------------------------------------------------------- | ----- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `GET /admin/mentor-trails`                               | R     | `?status=review\|approved\|adjust\|refused&mentorId&careerId&cursor&limit` | `{ items: MentorTrailListItem[], nextCursor }`                                                                   |
| `GET /admin/mentor-trails/:trailId`                      | R     | —                                                                          | `MentorTrailDetail`                                                                                              |
| `POST /admin/mentor-trails/:trailId/decision` **I**      | R     | `{ decision: 'approved'\|'adjust'\|'refused', message?: string, version }` | `MentorTrailDetail`                                                                                              |
| `POST /admin/mentor-trails/:trailId/decision/undo` **I** | R     | `{ decisionId, version }`                                                  | `MentorTrailDetail`                                                                                              |
| `POST /admin/mentor-trails/:trailId/draft` **I**         | F     | `{ version }`                                                              | `CatalogDraftView`. Só para `approved`. A segunda chamada responde `409 already_converted` com `details.draftId` |

```ts
interface MentorTrailListItem {
  id: string;
  name: string;
  status: 'review' | 'approved' | 'adjust' | 'refused';
  mentor: { id: string; name: string };
  career: { id: string; name: string };
  submittedAt: string;
  decidedAt: string | null;
  version: number;
}

interface MentorTrailDetail extends MentorTrailListItem {
  steps: string[];
  previous: { id: string; submittedAt: string; status: string }[];
  decisions: {
    id: string;
    decision: string;
    message: string | null;
    actor: { id: string; name: string };
    decidedAt: string;
  }[];
  draftId: string | null;
  undo: { decisionId: string; until: string } | null;
}
```

- `message` (de 8 a 1000 caracteres) é obrigatória em `adjust` e `refused`.
- Erros: `404 trail_not_found`, `409 not_in_review`, `409 stale_version`.
- **Aluno** — `GET /mentorship/trail` ganha `decisionMessage: string | null`. Campo aditivo.

## 5. Catálogo — `/admin/catalog` (F)

| Método e caminho                                        | Entrada                                                | Saída                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `GET /admin/catalog/careers`                            | —                                                      | `CareerAdminItem[]`                                                           |
| `POST /admin/catalog/careers` **I**                     | `{ name }`                                             | `CareerAdminItem` (não publicada, sem revisão) e um rascunho vazio            |
| `GET /admin/catalog/careers/:careerId`                  | —                                                      | `CareerAdminItem & { revisions: RevisionItem[]; drafts: CatalogDraftView[] }` |
| `POST /admin/catalog/careers/:careerId/drafts` **I**    | `{ fromRevisionId?: string }` (sem ele, usa a vigente) | `CatalogDraftView`                                                            |
| `GET /admin/catalog/drafts/:draftId`                    | —                                                      | `CatalogDraftView`                                                            |
| `PUT /admin/catalog/drafts/:draftId`                    | `{ content: CareerDraftDocument, version }`            | `CatalogDraftView` com `issues` de publicação recalculadas                    |
| `DELETE /admin/catalog/drafts/:draftId` **I**           | `?version`                                             | `{ ok: true }` (descarte lógico)                                              |
| `GET /admin/catalog/drafts/:draftId/preview`            | —                                                      | `CareerPreview` (somente leitura)                                             |
| `POST /admin/catalog/drafts/:draftId/publish` **I**     | `{ version, note?: string }`                           | `{ career: CareerAdminItem, revision: RevisionItem }`                         |
| `POST /admin/catalog/careers/:careerId/unpublish` **I** | `{ reason }`                                           | `CareerAdminItem`                                                             |
| `POST /admin/catalog/careers/:careerId/republish` **I** | —                                                      | `CareerAdminItem`. Exige revisão vigente                                      |

```ts
interface CareerAdminItem {
  id: string;
  name: string;
  published: boolean;
  position: number;
  currentRevision: { id: string; number: number; publishedAt: string } | null;
  enrolledCount: number;
  openDrafts: number;
}

interface RevisionItem {
  id: string;
  number: number;
  status: 'published' | 'superseded';
  publishedAt: string;
  publishedBy: { id: string; name: string } | null;
  enrolledCount: number;
}

interface CatalogDraftView {
  id: string;
  careerId: string;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  content: CareerDraftDocument;
  version: number;
  updatedAt: string;
  updatedBy: { id: string; name: string };
  issues: { path: (string | number)[]; code: string; message: string }[];
}

interface CareerDraftDocument {
  summary: string;
  dayToDay: string[];
  stages: {
    originId?: string;
    title: string;
    description: string;
    tasks: {
      originId?: string;
      title: string;
      topic: string;
      headline: string;
      xp: number;
      minutes: number;
      readingMinutes: number;
      reading: string[];
      mentorId: string | null;
      questions: {
        prompt: string;
        explanation: string;
        options: { label: string; correct: boolean }[];
      }[];
    }[];
    materials: {
      title: string;
      kind: 'video' | 'course' | 'article';
      durationMinutes: number;
      source: string;
      price: 'free' | 'paid';
      affiliate: boolean;
      url: string;
      partnerId: string | null;
    }[];
    certifications: { name: string; issuer: string; price: 'free' | 'paid'; url: string }[];
    recommendation: { mentorId: string; materialTitle: string; quote: string } | null;
  }[];
}
```

- Salvar aceita conteúdo incompleto (só tipos e limites de tamanho). As regras de publicação estão em [PLAN §6.4](plan.md#64-catálogo-com-revisões-d07). Publicar com pendências responde `422 draft_not_publishable` com `details.issues`.
- `CareerPreview` tem a mesma forma do `CareerDraftDocument`, com etapas e tarefas numeradas, mas sem `correct` nas alternativas e com `explanation` separada. Não grava tentativa nem XP.
- Eventos: `catalog.draft_created`, `catalog.published`, `catalog.unpublished`, `catalog.republished`, `catalog.draft_discarded`.

## 6. Denúncias — `/admin/cases`

| Método e caminho                                | Papel | Entrada                                                                                      | Saída                                   |
| ----------------------------------------------- | ----- | -------------------------------------------------------------------------------------------- | --------------------------------------- |
| `GET /admin/cases`                              | R     | `?status=open\|resolved&targetType&overdue=true&cursor&limit`. Abertos ordenados por `dueAt` | `{ items: CaseListItem[], nextCursor }` |
| `GET /admin/cases/:caseId`                      | R     | —                                                                                            | `CaseDetail`                            |
| `POST /admin/cases/:caseId/decision` **I**      | R     | `CaseDecisionBody`                                                                           | `CaseDetail`                            |
| `POST /admin/cases/:caseId/decision/undo` **I** | R     | `{ decisionId, version }`                                                                    | `CaseDetail`                            |

```ts
interface CaseListItem {
  id: string;
  targetType: 'post' | 'reply' | 'room' | 'member' | 'recommendation';
  status: 'open' | 'resolved';
  resolution: 'ignored' | 'removed' | 'suspended' | null;
  reportCount: number;
  topReason: string;
  openedAt: string;
  dueAt: string;
  version: number;
}

interface CaseDetail extends CaseListItem {
  reasons: Record<'spam' | 'offensive' | 'misinformation' | 'inappropriate' | 'other', number>;
  target: {
    available: boolean;
    excerpt: string | null;
    createdAt: string | null;
    author: { id: string; name: string } | null;
    context: string | null;
  };
  authorHistory: {
    previousCases: number;
    activeSanction: { kind: 'suspension' | 'ban'; endsAt: string | null } | null;
  };
  decisions: {
    id: string;
    action: string;
    reason: string;
    actor: { id: string; name: string };
    decidedAt: string;
  }[];
  allowedActions: ('ignore' | 'remove' | 'suspend')[];
  undo: { decisionId: string; until: string } | null;
}

type CaseDecisionBody =
  | { action: 'ignore'; reason: string; version: number }
  | { action: 'remove'; reason: string; version: number }
  | { action: 'suspend'; reason: string; removeContent: boolean; version: number };
```

- `reason`: de 8 a 500 caracteres. A lista de denunciantes nunca sai na resposta.
- `suspend` aplica 7 dias. Não vale para alvo do tipo `recommendation`, cujo autor é mentor de conteúdo oficial (`allowedActions` já omite).
- `remove`, por tipo de alvo:
  - post: `removedAt`;
  - resposta: `removedAt`;
  - sala: cancela e marca `removedAt`;
  - recomendação: `hiddenAt`;
  - membro: não se aplica.
- Desfazer devolve só o que a decisão mudou: a remoção volta se o conteúdo ainda existe; a suspensão é levantada se ainda está ativa e não foi substituída. Conteúdo expurgado nunca volta.
- Erros: `404 case_not_found`, `409 case_resolved`, `409 stale_version`, `422 action_not_allowed`.
- **Aluno** — `POST /stages/:stageId/recommendation/report` passa a aceitar o corpo opcional `{ reason?: ReportReason }` (padrão `other`). A resposta continua `{ ok: true }`.

## 7. Contas — `/admin/users` (F)

| Método e caminho                                        | Entrada                                                                                                 | Saída                                                |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `GET /admin/users`                                      | `?q` (≥ 3 caracteres, prefixo de e-mail ou nome) `&status=open\|suspended\|banned\|closed&cursor&limit` | `{ items: AdminUserItem[], nextCursor }`             |
| `GET /admin/users/:userId`                              | —                                                                                                       | `AdminUserDetail`                                    |
| `POST /admin/users/:userId/suspension` **I**            | `{ days: 1..30, reason, version }`                                                                      | `AdminUserDetail`                                    |
| `POST /admin/users/:userId/reactivation` **I**          | `{ reason, version }`                                                                                   | `AdminUserDetail`. Só levanta suspensão              |
| `POST /admin/users/:userId/ban` **I**, MFA recente      | `{ reason, confirmation: 'BANIR', version }`                                                            | `AdminUserDetail`                                    |
| `POST /admin/users/:userId/deletion` **I**, MFA recente | `{ reason, confirmation: 'EXCLUIR', version }`                                                          | `AdminUserDetail` com `status: 'closed'` e `purgeAt` |

```ts
interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  plan: 'free' | 'paid';
  status: 'open' | 'suspended' | 'banned' | 'closed';
  createdAt: string;
  version: number;
}

interface AdminUserDetail extends AdminUserItem {
  career: { id: string; name: string } | null;
  onboardingCompleted: boolean;
  sanctions: {
    id: string;
    kind: 'suspension' | 'ban';
    reason: string;
    startsAt: string;
    endsAt: string | null;
    liftedAt: string | null;
  }[];
  cases: { id: string; targetType: string; resolution: string | null; openedAt: string }[];
  purgeAt: string | null;
}
```

- `version` da conta é um contador de sanções e fechamento guardado em `User.adminVersion` (coluna nova, default 1).
- Nenhum dado de IA, currículo, áudio, mensagem ou campo de perfil fora dos permitidos.
- Erros: `404 user_not_found`, `409 account_closed`, `409 already_banned`, `409 not_suspended`, `409 stale_version`.
- **Aluno** — `POST /auth/login`, `POST /auth/oauth/:provider`, o callback OAuth, `POST /auth/refresh` e qualquer rota autenticada respondem `403 account_suspended` (`details: { until }`) ou `403 account_banned`. O callback OAuth redireciona para `/entrar?oauth=suspended|banned`.

## 8. Configurações — `/admin/settings` (F) e `/config` (público)

| Método e caminho                                       | Entrada                                   | Saída                                                                   |
| ------------------------------------------------------ | ----------------------------------------- | ----------------------------------------------------------------------- |
| `GET /admin/settings`                                  | —                                         | `{ flags: FlagView[], partners: PartnerView[], notices: NoticeView[] }` |
| `PUT /admin/settings/flags/:key` **I**                 | `{ enabled, reason, version }`            | `FlagView`                                                              |
| `POST /admin/settings/partners` **I**                  | `{ name 2..80, url https }`               | `PartnerView`                                                           |
| `PUT /admin/settings/partners/:partnerId` **I**        | `{ name?, url?, active?, version }`       | `PartnerView`                                                           |
| `POST /admin/settings/notices` **I**                   | `{ title 3..100, text 5..500 }`           | `NoticeView` (`draft`)                                                  |
| `PUT /admin/settings/notices/:noticeId` **I**          | `{ title?, text?, version }` (só `draft`) | `NoticeView`                                                            |
| `POST /admin/settings/notices/:noticeId/publish` **I** | `{ version }`                             | `NoticeView`. Retira o publicado anterior na mesma transação            |
| `POST /admin/settings/notices/:noticeId/retire` **I**  | `{ version }`                             | `NoticeView`                                                            |
| `GET /config`                                          | público                                   | `{ notice: { id, title, text, publishedAt } \| null }`                  |

```ts
interface FlagView {
  key: 'resume_analysis' | 'interview' | 'room_creation';
  label: string;
  detail: string;
  enabled: boolean;
  version: number;
  updatedAt: string;
}
interface PartnerView {
  id: string;
  name: string;
  url: string;
  active: boolean;
  materials: number;
  version: number;
}
interface NoticeView {
  id: string;
  title: string;
  text: string;
  status: 'draft' | 'published' | 'retired';
  version: number;
  publishedAt: string | null;
  retiredAt: string | null;
}
```

- Com a flag desligada, a API responde `403 feature_disabled` (`details: { feature }`) em:
  - `POST /ai/resume/analyses`;
  - `POST /ai/interviews` (só no início; entrevista já iniciada pode terminar);
  - `POST /community/rooms`.
- Não há métrica de cliques (INT-11).

## 9. Equipe — `/admin/team` (F)

| Método e caminho                                                  | Entrada               | Saída                                                  |
| ----------------------------------------------------------------- | --------------------- | ------------------------------------------------------ |
| `GET /admin/team`                                                 | —                     | `{ members: TeamMemberView[], invites: InviteView[] }` |
| `POST /admin/team/invites` **I**, MFA recente                     | `{ email, role }`     | `InviteView`. E-mail entra no outbox                   |
| `POST /admin/team/invites/:inviteId/resend` **I**                 | —                     | `InviteView` (token novo; o anterior é revogado)       |
| `POST /admin/team/invites/:inviteId/revoke` **I**                 | —                     | `InviteView`                                           |
| `PUT /admin/team/members/:memberId/role` **I**, MFA recente       | `{ role, version }`   | `TeamMemberView`                                       |
| `POST /admin/team/members/:memberId/revoke` **I**, MFA recente    | `{ reason, version }` | `TeamMemberView`. Revoga sessões                       |
| `POST /admin/team/members/:memberId/mfa-reset` **I**, MFA recente | `{ reason, version }` | `TeamMemberView`. Revoga sessões                       |

```ts
interface TeamMemberView {
  id: string;
  name: string;
  email: string;
  role: 'founder' | 'reviewer';
  status: 'active' | 'revoked';
  mfaEnrolled: boolean;
  lastActiveAt: string | null;
  version: number;
}
interface InviteView {
  id: string;
  email: string;
  role: 'founder' | 'reviewer';
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expiresAt: string;
  delivery: 'pending' | 'sent' | 'failed';
}
```

- Erros:
  - `409 member_exists` e `409 invite_pending` para e-mail que já tem acesso ou convite;
  - `409 last_founder` para remoção ou rebaixamento do último Fundador ativo;
  - `422 self_change` para alteração do próprio papel ou acesso;
  - `422 self_reset` para reset do próprio MFA.
- Aceite de convite: `google/start?invite=<token>` com o e-mail Google verificado igual ao do convite. Senão: `302 /entrar?erro=convite_email`. Convite expirado, revogado ou usado: `302 /entrar?erro=convite_invalido`.

## 10. Visão geral — `/admin/overview` (R)

| Método e caminho      | Saída      |
| --------------------- | ---------- |
| `GET /admin/overview` | `Overview` |

```ts
interface Overview {
  generatedAt: string;
  queues: {
    id: 'mentorships' | 'mentor_trails' | 'cases';
    count: number;
    overdue: number;
    oldestDueAt: string | null;
    href: string;
  }[];
  metrics: {
    id: string;
    label: string;
    value: number;
    definition: string;
    period: { from: string; to: string };
  }[];
  activity: {
    id: string;
    action: string;
    actor: { id: string; name: string } | null;
    target: { type: string; id: string };
    at: string;
  }[];
}
```

- `metrics`, só para o Fundador:
  - `decisions_7d`: decisões administrativas nos últimos 7 dias, contadas na auditoria;
  - `signups_7d`: contas criadas nos últimos 7 dias;
  - `active_learners_7d`: usuários distintos com `StudyActivity` nos últimos 7 dias.
- O Revisor recebe `metrics: []`. Em `activity` vê só eventos de mentoria, propostas e casos.
