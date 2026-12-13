# Nortly API — Plano 3: Social e conta

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pôr no ar a parte social e a conta: perfil e privacidade (público por padrão), mentoria com decisões de admin, notificações persistidas, comunidade (posts, respostas, curtidas, denúncias, bloqueios, mentores públicos, pessoas), salas de estudo com presença real e minutos que contam streak, compartilhar figurinha, `GET /me/summary` com sala e notificações reais, conta e exclusão, com o seed social.

**Architecture:** Novos módulos `profile`, `mentorship`, `admin`, `notifications`, `community`, `rooms` e `account`, na receita dos Planos 1 e 2. A identidade pública de qualquer pessoa sai de um único helper (`PublicProfiles` no `profile`), que aplica as flags de privacidade; bloqueios e denúncias saem de um único helper (`Moderation` no `community`), que toda leitura social consulta. Presença em sala é uma linha por usuário (`room_presences`), e os minutos são calculados pelo servidor desde a entrada. Exclusão fecha a conta na hora (`users.closed_at`, e-mail e telefone liberados, sessões revogadas, conteúdo social apagado ou escondido) e um use-case de expurgo apaga o resto em cascata depois de 30 dias.

**Tech Stack:** o do Plano 2 (NestJS 12, Fastify 5, Prisma 7.10.1, zod 4.6.5, vitest 5, Testcontainers). Sem dependência nova.

**Spec:** `docs/superpowers/specs/2026-10-21-nortly-api-design.md` (seções 5.5 conexões e push, 6 comunidade e salas, mentoria, perfil, notificações e conta, 8, 9 itens 4, 5, 6, 8 e 11). Roadmap: `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md`. ADRs: `docs/adr/0001-architecture.md`, `docs/adr/0002-derived-progress.md`. Contrato no web (`W/` = `/Users/devgabriel/Desktop/side-projects/nortly-web`): `W/src/features/{community,mentorship,profile,shell,album}/schemas/*.ts`, `W/src/features/*/services/*.service.ts` e `W/src/mocks/{community,community-rooms,community-state,mentorship,mentorship-store,profile,profile-store,shell,album}.handlers.ts`/`.ts`.

## Global Constraints

- Todas as regras do `CLAUDE.md` do repo valem (sem comentários, ≤ 250 linhas em `src/`, kebab-case, `interface`/`type`, sem `any`/`as`, imports relativos, `AppError`, `ZodValidationPipe`, `Tx` repassado, Prisma só em `database/` e `repositories/`).
- Lint de camadas, já aprendido no Plano 2: `domain/` não importa `interfaces/` nem outro módulo (tipos estruturais); `dtos/` não importa `domain/`; controller só importa use-cases, dtos, helper da raiz e `index` de outro módulo; helper da raiz pode importar `index` de outro módulo e `database`.
- Todo use-case tem `.use-case.test.ts` ao lado (`check:structure` cobra). Módulo com `controllers/` tem `<modulo>.module.ts` e `index.ts`.
- Respostas seguem os schemas zod do web citados em cada task (nomes, nulabilidade, enums), salvo os desvios listados em "Decisões". Mensagens de erro em inglês; `code` igual ao do mock (`W/src/mocks/*.handlers.ts`) onde o mock tem um.
- Testes de integração parseiam `res.body` com o schema zod do `dtos/` antes de ler campos (o lint barra acesso a membro de `any`); erros com `expect(res.body).toMatchObject({ code: '...' })`.
- Números do produto só em `src/config/product-rules.ts`. A Task 1 acrescenta: `postMaxLength: 1000`, `feedLimit: 50`, `excerptLength: 80`, `roomCapacity: 8`, `roomLiveMinutes: 120`, `roomStreakSeconds: 900`, `mentorReviewBusinessDays: 5`, `mentorRetryDays: 7`, `pushPerDay: 2`, `streakRiskTime: '21:30'`, `defaultReminderTime: '19:30'`, `notificationCenterLimit: 50`, `accountPurgeDays: 30`.
- Fuso `America/Sao_Paulo` para dia e horário de sala, limite diário de push e "hoje"; sempre por `src/common/sao-paulo-time.ts`.
- Nome, carreira e foto de outra pessoa numa resposta social saem **só** de `PublicProfiles` (direto ou via `Authors`). Nenhum repositório social devolve `users.name` para exibição.
- Toda leitura social (posts, respostas, curtidas, salas, participantes, interessados, mentores, pessoas, notificação de resposta, sala do summary) aplica `Moderation.hiddenFor(viewerId)` e ignora contas com `users.closed_at` preenchido.
- Repositório só **grava** tabelas do próprio módulo; ler tabela de outro módulo num repositório é permitido (ADR 0002).
- Todo módulo novo que usa tempo registra `{ provide: CLOCK, useValue: systemClock }` e lê a hora só pelo `Clock`.
- Envio externo (push) acontece depois do commit; falha é logada em `warn` e nunca muda a resposta (mesma regra do `Mailer`).
- Migração por task: `npm run db:migrate:dev -- --name <nome>` e depois `npm run db:generate` (o `migrate dev` do Prisma 7 não regenera o client). Se o `migrate dev` recusar por ser não interativo, gerar o SQL com `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script` numa pasta `prisma/migrations/$(date +%Y%m%d%H%M%S)_<nome>/migration.sql` e aplicar com `npm run db:migrate`. Nunca editar migração já commitada.
- Todo `*.int.test.ts` que usa conteúdo chama `seedTestCatalog(testApp)` no `beforeEach`. Tempo em teste de integração se controla gravando datas no banco (`test/social.ts`, `test/rooms.ts`), nunca com `sleep`.
- `npm run check` verde ao fim de cada task. Ao concluir cada task, marcar os checkboxes dela neste arquivo. Commits em inglês (Conventional Commits) terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

**Fora deste plano (Plano 4):** avatar (`PUT`/`DELETE /profile/avatar`, `avatarUrl` real, MinIO); jobs que chamam o `Notifier` (lembrete diário, streak em risco às 21:30, sala começando em 15 min) e o agendamento do expurgo; resultados salvos reais de IA atrás do `SavedResultsReader`; ajustes de contrato no web listados em "Decisões".

## Decisões deste plano

Registradas aqui e no ADR 0003 (Task 13).

1. **`account` é um módulo próprio.** A spec põe conta e exclusão no `profile`, mas a conta lista bloqueios (`community`) e a comunidade depende da privacidade (`profile`): juntar criaria ciclo. Grafo: `profile` → `auth`, `trail`, `progress`; `mentorship` → `auth`, `profile`, `content`; `admin` → `mentorship`; `notifications` → `auth`; `community` → `auth`, `profile`, `mentorship`, `notifications`, `content`, `progress`; `rooms` → `auth`, `community`, `progress`, `content`; `album` → `community`, `rooms` (além do que já tinha); `shell` → `rooms`, `notifications` (além do que já tinha); `account` → `auth`, `profile`, `community`, `rooms`, `notifications`.
2. **Nome sempre visível; perfil não:** o nome de exibição aparece em toda parte (posts, respostas, salas, ranking, notificações). Com `showAvatar` desligada, os outros não veem foto (`avatarUrl: null`) nem o perfil: `GET /community/people/:id` sai `private` com `{ id, name }` mesmo para mentor verificado; o mentor continua em `GET /community/mentors` (só a página de perfil fica oculta). `showCareer` desligada → `careerId: null`. O próprio usuário sempre vê os próprios dados.
3. **Mentor com privacidade:** `title` vira `''` com `showJobTitle` desligada; `level` e `streakDays` viram `null` com `showLevelStreak` desligada; `careerId` vira `null` com `showCareer` desligada; `links` só traz os provedores com a flag ligada. Desvio de contrato (`mentorSchema` do web exige número e carreira): o Plano 4 torna esses campos nuláveis no web.
4. **Tags e carreiras vêm do conteúdo:** tag de post ∈ ids das carreiras publicadas ∪ `{'duvida', 'conquista'}`; carreira de sala e de trilha de mentor ∈ carreiras publicadas. O Plano 4 alarga os enums fixos do web (`postTagSchema`, `careerIdSchema`, `trailCareerSchema`).
5. **Perfil de pessoa:** `public` só para mentor verificado com `showAvatar` ligada (único formato público do contrato); qualquer outra pessoa sai `private` com `{ id, name }`. Bloqueada, inexistente ou com conta fechada → 404 `person_not_found`.
6. **Bloqueio é de mão única** (esconde o bloqueado para quem bloqueou) e tem uma tabela só (`blocks`), lida por `Moderation`. Denúncia de `post`, `reply` e `room` esconde o alvo só para quem denunciou; denúncia de `member` é registrada e não esconde nada (o bloqueio é a ferramenta para isso).
7. **Sala:** `day` + `time` viram `startsAt` (SP). Ao vivo de `startsAt` até `startsAt + 120 min`; ciclos de foco seguidos a partir de `startsAt`. Sala encerrada some das listas e responde 404 `room_not_found`. Criar com horário de hoje já passado é aceito enquanto a sala não encerrou (já nasce ao vivo); encerrada → 422 `invalid_room`. `studyingCount` conta todos os presentes (é a base da capacidade); a lista `participants` omite quem eu bloqueei. Uma presença por usuário: entrar numa sala tira da anterior. `time` sai no formato do mock, `19h30`.
8. **Minutos de sala:** o servidor calcula `min(agora, fim da sala) − joinedAt`; com ≥ 900 s grava `StudyDays.record({ kind: 'room' })` uma vez por presença (atualização condicional `streak_counted = false`). Sair e entrar de novo zera `joinedAt`.
9. **Notificações** são gravadas por evento real. Neste plano o único evento é "resposta em post seu" (preferência `communityReplies`). O `Notifier` já aplica preferência, deduplicação por `dedupeKey` e o limite de 2 pushes por dia (SP); push vai para a porta `PushSender` (`LogPushSender`). Os jobs do Plano 4 só chamam o `Notifier`.
10. **Exclusão:** `DELETE /account` fecha a conta na mesma transação: `closed_at`, e-mail trocado por `closed-<id>@closed.nortly.invalid`, telefone `null`, identidades OAuth apagadas, refresh tokens revogados; posts do usuário ficam `removed` (texto apagado, respostas dos outros continuam), respostas, curtidas, denúncias, bloqueios, presença e lembretes dele são apagados, salas criadas por ele que não encerraram são canceladas, notificações em que ele é ator são apagadas. O `AuthGuard` recusa access token de conta fechada. `PurgeClosedAccountsUseCase` apaga em cascata quem fechou há ≥ 30 dias; o Plano 4 agenda.
11. **Resultados salvos** (`savedResults`) vêm da porta `SavedResultsReader` (`NoSavedResults` devolve zeros e `clear` não faz nada) até o Plano 4.
12. **Admin:** `GET /admin/reviews`, `POST /admin/mentorships/:userId/decision`, `POST /admin/mentor-trails/:trailId/decision`, todos `@Roles('admin')`. Os endpoints de protótipo do mock não existem.
13. **Bio de mentor** só pelo seed (`MentorshipRepository.setBio`); nenhum endpoint escreve bio.
14. **Conexões LinkedIn/GitHub** são a porta `ConnectionProvider` (`FakeConnectionProvider`): `linkedin.com/in/<slug>` e `@<slug>`, com `slug` = nome sem acento, minúsculo, espaços viram `-`.

## Review Focus

1. **Privacidade vazando:** uma pessoa com `showAvatar` e `showCareer` desligadas posta, responde, cria sala, entra em sala, pede lembrete e é verificada como mentora; outra pessoa percorre feed, detalhe, salas, detalhe de sala, mentores, pessoa, ranking e a notificação de resposta e nunca encontra a carreira dela, a foto nem o perfil (pessoa `private`; continua na lista de mentores); o nome aparece. Teste de varredura na Task 11.
2. **Bloqueio valendo em toda parte:** depois de A bloquear B, nada de B aparece para A em feed, detalhe (`hidden`), contagem de respostas, curtidas (404), sala criada por B, participantes, interessados, mentores, pessoa (404), sala do summary e notificações; C continua vendo tudo. Teste de varredura na Task 11.
3. **Minutos de sala inflados:** 14 min de presença não contam; 15 contam uma vez; duas chamadas paralelas não gravam duas atividades; sair e voltar zera o tempo; presença que passa do fim da sala só conta até o fim. Testes na Task 9.
4. **Exclusão deixando dados:** depois do expurgo, nenhuma tabela com chave para `users` tem linha do usuário (varredura pelo `information_schema`); antes do expurgo, access token antigo, refresh antigo e login antigo falham, e o mesmo e-mail e telefone criam conta nova. Testes na Task 12.
5. **Sala lotando além da capacidade:** 9 entradas paralelas numa sala de 8 deixam 8 presenças e uma resposta 409 `room_full` (lock `FOR UPDATE` na sala). Teste na Task 9.

---

### Task 1: Perfil e privacidade (`profile`)

**Files:**

- Modify: `prisma/schema.prisma` (`User.closedAt`, modelo `Profile`); migração `profile`
- Modify: `src/config/product-rules.ts` (valores das Global Constraints)
- Create em `src/profile/`: `profile.module.ts`, `index.ts`, `profiles.ts` (+ teste), `public-profiles.ts` (+ teste)
- `domain/privacy.ts` (+ teste)
- `interfaces/profile.repository.ts`, `interfaces/public-identity.repository.ts`, `interfaces/connection-provider.ts`
- `repositories/prisma-profile.repository.ts`, `repositories/prisma-public-identity.repository.ts`
- `services/fake-connection-provider.ts` (+ teste)
- `dtos/profile.dto.ts`
- `use-cases/`: `get-profile`, `update-privacy`, `update-about`, `connect-provider`, `disconnect-provider` (`.use-case.ts` + `.use-case.test.ts`)
- `controllers/profile.controller.ts`
- Create: `test/fakes/profile-repository.ts`, `test/fakes/public-identity-repository.ts`, `test/profile-setup.ts`, `test/social.ts`
- Test: `src/profile/profile.int.test.ts`
- Modify: `src/app.module.ts` (`ProfileModule`)

**Interfaces:**

- Consumes: `USER_REPOSITORY`, `PLAN_TIER_READER` (Plano 1); `Trails.require` (Plano 2); `XpLedger.totals`, `StudyDays.streak` (Plano 2).
- Produces (`src/profile/index.ts`): `ProfileModule`, `Profiles`, `PublicProfiles` e os tipos abaixo.

```ts
export type PrivacyKey =
  | 'showAvatar'
  | 'showCareer'
  | 'showJobTitle'
  | 'showLevelStreak'
  | 'showStickers'
  | 'showLinkedin'
  | 'showGithub'
  | 'showRanking';
export type PrivacySettings = Record<PrivacyKey, boolean>;
export type ConnectionKind = 'linkedin' | 'github';
export interface ProfileConnections {
  linkedin: string | null;
  github: string | null;
}
export interface ProfileRecord {
  userId: string;
  privacy: PrivacySettings;
  situation: string | null;
  jobTitle: string;
  connections: ProfileConnections;
}
export interface ProfileRepository {
  find(tx: Tx, userId: string): Promise<ProfileRecord>;
  savePrivacy(tx: Tx, userId: string, patch: Partial<PrivacySettings>): Promise<PrivacySettings>;
  saveAbout(tx: Tx, userId: string, about: { situation: string; jobTitle: string }): Promise<void>;
  saveConnection(
    tx: Tx,
    userId: string,
    kind: ConnectionKind,
    handle: string | null,
  ): Promise<ProfileConnections>;
}
export interface ConnectionProvider {
  connect(kind: ConnectionKind, user: { id: string; name: string }): Promise<string>;
}
export const CONNECTION_PROVIDER: unique symbol;
export interface IdentityFacts {
  id: string;
  name: string;
  careerId: string | null;
  privacy: PrivacySettings;
}
export interface PublicIdentityRepository {
  facts(tx: Tx, userIds: readonly string[]): Promise<IdentityFacts[]>;
}
export interface PublicIdentity {
  id: string;
  name: string;
  careerId: string | null;
  avatarUrl: string | null;
  profileVisible: boolean;
}
export class PublicProfiles {
  identities(
    tx: Tx,
    viewerId: string,
    userIds: readonly string[],
  ): Promise<Map<string, PublicIdentity>>;
  privacyOf(tx: Tx, userIds: readonly string[]): Promise<Map<string, PrivacySettings>>;
}
export class Profiles {
  find(tx: Tx, userId: string): Promise<ProfileRecord>;
  connect(
    tx: Tx,
    user: { id: string; name: string },
    kind: ConnectionKind,
  ): Promise<ProfileConnections>;
  setConnection(
    tx: Tx,
    userId: string,
    kind: ConnectionKind,
    handle: string,
  ): Promise<ProfileConnections>;
}
```

- `ProfileRepository.find` devolve os padrões quando não há linha (todas as flags `true`, `jobTitle: ''`, conexões `null`); `situation` = `profiles.situation`, senão o `startingPoint` do `onboarding_profiles` (leitura cruzada), senão `null`. `saveConnection(..., null)` também desliga `showLinkedin`/`showGithub`. Gravações por `upsert`.
- `PublicIdentityRepository.facts`: lê `users` (só `closed_at` nulo), `trail_enrollments` e `profiles`; usuário sem linha em `profiles` recebe as flags padrão. Conta fechada não volta (fica fora do `Map`).
- `publicIdentity(facts: IdentityFacts, viewerId: string): PublicIdentity` em `domain/privacy.ts`: `name` sempre o real; `facts.id === viewerId` → carreira real e `profileVisible: true`; senão `careerId` = `showCareer ? careerId : null` e `profileVisible` = `showAvatar`; `avatarUrl` sempre `null` (Plano 4 liga a foto só quando `profileVisible`). `defaultPrivacy: PrivacySettings` (tudo `true`) e `privacyKeys` também ficam aí.
- `Profiles.connect`: mantém o handle se já existe; senão pede ao `ConnectionProvider`. `FakeConnectionProvider` segue a Decisão 14 (`'Júlia Prado'` → `linkedin.com/in/julia-prado`, `@julia-prado`).

Modelos:

| Modelo                 | Campos                                                                                                                                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User` (alterado)      | `closedAt DateTime? @map("closed_at") @db.Timestamptz(3)`                                                                                                                                                                                                                                         |
| `Profile` (`profiles`) | `userId` (`@id`, FK cascade), `showAvatar`, `showCareer`, `showJobTitle`, `showLevelStreak`, `showStickers`, `showLinkedin`, `showGithub`, `showRanking` (todas `Boolean @default(true)`), `situation String?`, `jobTitle String @default("")`, `linkedin String?`, `github String?`, `updatedAt` |

Endpoints (respostas: `W/src/features/profile/schemas/profile.schema.ts`):

| Rota                                    | Corpo                                        | Sucesso                     | Erros                                          |
| --------------------------------------- | -------------------------------------------- | --------------------------- | ---------------------------------------------- |
| `GET /profile`                          | —                                            | 200 `profileOverviewSchema` | 409 `onboarding_required`, 401                 |
| `PATCH /profile/privacy`                | parcial de `PrivacySettings` (booleanos)     | 200 `privacySettingsSchema` | 422 `invalid_body`                             |
| `PATCH /profile/about`                  | `{ situation, jobTitle }` (enum; trim, ≤ 80) | 200 `profileOverviewSchema` | 422 `invalid_about`, 409 `onboarding_required` |
| `POST /profile/connections/:provider`   | —                                            | 200 `connectionsSchema`     | 404 `not_found`                                |
| `DELETE /profile/connections/:provider` | —                                            | 200 `connectionsSchema`     | 404 `not_found`                                |

`GET /profile`: `name` do usuário; `avatarUrl: null`; `plan` do `PlanTierReader`; `privacy`; `preview` = `{ careerName, level, streakDays: streak.current, xpTotal, xpToNextLevel: level.toNextLevel }`; `situation` validada contra `['studying', 'other-area', 'restarting', 'first-contact']` (outro valor → `null`); `jobTitle`; `connections`; `maxNotificationsPerDay: 2`.

`test/social.ts`: `markClosed(testApp, userId: string, at?: Date): Promise<void>` (grava `users.closed_at` direto) e `setPrivacy(agent: supertest.Agent, patch: Partial<Record<string, boolean>>): Promise<void>` (`PATCH /profile/privacy`). `test/profile-setup.ts`: `profileKit()` com os fakes e `Profiles`/`PublicProfiles` montados.

- [x] **Step 1: Testes de domínio e do fake de conexão**

```ts
const facts = { id: 'b', name: 'Bia', careerId: 'cloud', privacy: defaultPrivacy };
expect(publicIdentity(facts, 'a')).toEqual({
  id: 'b',
  name: 'Bia',
  careerId: 'cloud',
  avatarUrl: null,
  profileVisible: true,
});
const hidden = { ...facts, privacy: { ...defaultPrivacy, showAvatar: false, showCareer: false } };
expect(publicIdentity(hidden, 'a')).toMatchObject({
  name: 'Bia',
  careerId: null,
  profileVisible: false,
});
expect(publicIdentity(hidden, 'b')).toMatchObject({
  name: 'Bia',
  careerId: 'cloud',
  profileVisible: true,
});
expect(
  await new FakeConnectionProvider().connect('linkedin', { id: 'x', name: 'Júlia Prado' }),
).toBe('linkedin.com/in/julia-prado');
expect(await new FakeConnectionProvider().connect('github', { id: 'x', name: 'Júlia Prado' })).toBe(
  '@julia-prado',
);
```

- [x] **Step 2: Rodar `npm test -- src/profile`** — Expected: FAIL (módulo inexistente).
- [x] **Step 3: Modelos, migração `profile` (+ `npm run db:generate`), `productRules`, domínio, repositórios, fake e helpers.** `PublicProfiles` busca os fatos de uma vez para a lista de ids (sem N+1).
- [x] **Step 4: Testes unitários dos helpers e use-cases com fakes**
  - `Profiles.connect` não troca um handle existente; `disconnect-provider` grava `null` e o `find` seguinte tem `privacy.showGithub === false`.
  - `UpdateAboutUseCase` grava `jobTitle` aparado; `GetProfileUseCase` sem matrícula → `ConflictError` `onboarding_required`.
  - `PublicProfiles.identities` não devolve ids ausentes no fake (conta fechada).
- [x] **Step 5: Escrever `profile.int.test.ts`**

```ts
it('starts public with every privacy flag on', async () => {
  const { agent } = await onboardedAgent(testApp);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(Object.values(profile.privacy).every(Boolean)).toBe(true);
  expect(profile).toMatchObject({
    plan: 'free',
    preview: { careerName: 'Back-end', level: 1, streakDays: 0, xpTotal: 0, xpToNextLevel: 100 },
    connections: { linkedin: null, github: null },
    maxNotificationsPerDay: 2,
  });
});

it('turns the display flag off when a provider is disconnected', async () => {
  const { agent } = await onboardedAgent(testApp);
  const connected = connectionsSchema.parse(
    (await agent.post('/profile/connections/linkedin').expect(200)).body,
  );
  expect(connected.linkedin).toBe('linkedin.com/in/ana');
  await agent.delete('/profile/connections/linkedin').expect(200);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.connections.linkedin).toBeNull();
  expect(profile.privacy.showLinkedin).toBe(false);
});
```

E ainda: `PATCH /profile/privacy { showRanking: false }` → resposta com `showRanking: false` e as outras `true`, persistido no `GET`; `{ showAvatar: 'no' }` → 422 `invalid_body`; `PATCH /profile/about { situation: 'astronaut', jobTitle: 'x' }` → 422 `invalid_about`; `jobTitle` com 81 caracteres → 422 `invalid_about`; `{ situation: 'studying', jobTitle: '  Analista  ' }` → `jobTitle: 'Analista'`; cadastro por `POST /onboarding/register` com `startingPoint: 'other-area'` → `GET /profile` com `situation: 'other-area'`; `POST /profile/connections/twitter` → 404 `not_found`; sem cookie → 401.

- [x] **Step 6: Dtos, controller e `ProfileModule` (importa `AuthModule`, `TrailModule`, `ProgressModule`; provê `CONNECTION_PROVIDER` com `FakeConnectionProvider`; exporta `Profiles`, `PublicProfiles`); registrar no `AppModule`.**
- [x] **Step 7: Rodar `npm run check`** — Expected: verde.
- [x] **Step 8: Commit** — `feat: add public-by-default profile, privacy flags and fake connections`

---

### Task 2: `showRanking` no ranking

**Files:**

- Modify: `src/ranking/interfaces/weekly-xp.repository.ts`, `src/ranking/repositories/prisma-weekly-xp.repository.ts`, `src/ranking/domain/rank.ts` (+ teste), `src/ranking/ranking-board.ts`, `test/fakes/weekly-xp-repository.ts`
- Test: `src/ranking/ranking.int.test.ts`, `src/shell/shell.int.test.ts`

**Interfaces:**

- Consumes: tabela `profiles` e `users.closed_at` (Task 1), por leitura cruzada no repositório.
- Produces: `WeeklyXpRow` e `WeeklyXpFact` ganham `listed: boolean` (= `showRanking`). `rankWeekly(rows, me, topSize)` mantém a assinatura.

Regras de `rankWeekly`: descarta linhas com `listed: false`, exceto a minha; posições recalculadas só entre as linhas que ficaram (a pessoa oculta não ocupa posição dos outros); `nickname` é sempre o nome real. `totals` exclui `closed_at` preenchido; usuário sem linha em `profiles` é `listed: true`.

- [x] **Step 1: Testes de `rankWeekly`**
  - `[a 300 listed, b 200 listed:false, c 100]`, eu = `c` → `top` = `[a 1º, c 2º]`, `me.position 2`, `target { position: 1, xpNeeded: 201 }`.
  - Eu = `b` com `listed: false` → continuo no ranking que eu vejo: `me { position: 2, xp: 200 }`.
- [x] **Step 2: Rodar `npm test -- src/ranking`** — Expected: FAIL. Implementar domínio, repositório e board — Expected: PASS.
- [x] **Step 3: Integração** em `ranking.int.test.ts`: três usuários com `grantXp` (300, 200, 50), cada um com seu agente de `signIn`, e o logado com 100; o de 200 faz `setPrivacy({ showRanking: false })` → o logado vê `[300, 100, 50]` com ele em 2º; o oculto ainda vê a si mesmo com `xp: 200`; o de 300 faz `setPrivacy({ showAvatar: false })` → continua no ranking com o nome real; `markClosed` no de 50 → some. Em `shell.int.test.ts`: `ranking.top` do summary não contém quem desligou `showRanking`.
- [x] **Step 4: Rodar `npm run check`** — Expected: verde.
- [x] **Step 5: Commit** — `feat: hide people who opt out of the weekly ranking`

---

### Task 3: Mentoria e decisões de admin (`mentorship`, `admin`)

**Files:**

- Modify: `prisma/schema.prisma`; migração `mentorship`
- Create em `src/mentorship/`: `mentorship.module.ts`, `index.ts`, `mentors.ts` (+ teste), `mentorship-decisions.ts` (+ teste)
- `domain/mentorship-state.ts` (+ teste)
- `interfaces/mentorship.repository.ts`, `interfaces/mentor-trail.repository.ts`
- `repositories/prisma-mentorship.repository.ts`, `repositories/prisma-mentor-trail.repository.ts`
- `dtos/mentorship.dto.ts`
- `use-cases/`: `get-mentorship`, `connect-linkedin`, `apply-mentorship`, `get-mentor-trail`, `submit-mentor-trail` (+ testes)
- `controllers/mentorship.controller.ts`
- Create em `src/admin/`: `admin.module.ts`, `index.ts`, `dtos/admin.dto.ts`, `use-cases/list-reviews`, `use-cases/decide-mentorship`, `use-cases/decide-mentor-trail` (+ testes), `controllers/admin.controller.ts`
- Create: `test/fakes/mentorship-repository.ts`, `test/fakes/mentor-trail-repository.ts`, `test/mentorship.ts`
- Test: `src/mentorship/mentorship.int.test.ts`, `src/admin/admin.int.test.ts`
- Modify: `src/app.module.ts` (`MentorshipModule`, `AdminModule`)

**Interfaces:**

- Consumes: `Profiles.find`, `Profiles.connect`, `Profiles.setConnection` (Task 1); `CONTENT_REPOSITORY.listCareers` (Plano 2); `USER_REPOSITORY`.
- Produces (`src/mentorship/index.ts`):

```ts
export type MentorshipStatus = 'pending' | 'verified' | 'refused';
export interface MentorshipRecord {
  userId: string;
  status: MentorshipStatus;
  jobTitle: string;
  reason: string;
  linkedinUrl: string;
  bio: string;
  submittedAt: Date;
  decidedAt: Date | null;
}
export type MentorTrailStatus = 'review' | 'approved' | 'adjust' | 'refused';
export interface MentorTrailRecord {
  id: string;
  mentorId: string;
  name: string;
  careerId: string;
  steps: string[];
  status: MentorTrailStatus;
  submittedAt: Date;
  decidedAt: Date | null;
}
export interface MentorFacts {
  userId: string;
  jobTitle: string;
  bio: string;
  trailsPublished: number;
}
export class Mentors {
  verifiedAmong(tx: Tx, userIds: readonly string[]): Promise<Set<string>>;
  listVerified(tx: Tx): Promise<MentorFacts[]>;
  find(tx: Tx, userId: string): Promise<MentorFacts | null>;
}
export type ApplicationDecision = 'verified' | 'refused';
export type TrailDecision = 'approved' | 'adjust' | 'refused';
export class MentorshipDecisions {
  pending(tx: Tx): Promise<{ mentorships: MentorshipRecord[]; trails: MentorTrailRecord[] }>;
  decideApplication(
    tx: Tx,
    userId: string,
    decision: ApplicationDecision,
    at: Date,
  ): Promise<MentorshipRecord>;
  decideTrail(
    tx: Tx,
    trailId: string,
    decision: TrailDecision,
    at: Date,
  ): Promise<MentorTrailRecord>;
}
export { ApplyMentorshipUseCase, SubmitMentorTrailUseCase };
```

- `MentorshipRepository { find(tx, userId); upsertApplication(tx, record: Omit<MentorshipRecord, 'bio' | 'decidedAt'>); decide(tx, userId, status, at); listByStatus(tx, status); verifiedAmong(tx, ids); setBio(tx, userId, bio) }`; `listByStatus('verified')` e `verifiedAmong` excluem `users.closed_at` preenchido. `MentorTrailRepository { create(tx, record); latestOf(tx, mentorId); find(tx, id); decide(tx, id, status, at); listInReview(tx); countApproved(tx, mentorIds): Promise<Map<string, number>> }`.
- `decideApplication`: sem linha → `NotFoundError('mentorship_not_found')`; status ≠ `pending` → `ConflictError('not_pending')`. `decideTrail`: inexistente → 404 `trail_not_found`; status ≠ `review` → 409 `not_in_review`.
- `mentorshipState(record: MentorshipRecord | null, fallback: { linkedinUrl: string | null; jobTitle: string }, now: Date, rules: { reviewBusinessDays: number; retryDays: number }): MentorshipStateView` em `domain/mentorship-state.ts`: `status` = `record?.status ?? 'none'`; `linkedinUrl` = `fallback.linkedinUrl`; `jobTitle` = `record?.jobTitle ?? (fallback.jobTitle || null)`; `submittedAt` ISO ou `null`; `retryAvailableAt` = recusado e `decidedAt + 7 dias > now` → ISO, senão `null`; `reviewBusinessDays: 5`; `retryDays: 7`.

Modelos:

| Modelo                          | Campos                                                                                                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Mentorship` (`mentorships`)    | `userId` (`@id`, FK cascade), `status` (enum `MentorshipStatus`: `pending`, `verified`, `refused`), `jobTitle`, `reason`, `linkedinUrl`, `bio String @default("")`, `submittedAt`, `decidedAt?`; índice `(status)` |
| `MentorTrail` (`mentor_trails`) | `id`, `mentorId` (FK `User` cascade), `name`, `careerId` (FK `Career`), `steps String[]`, `status` (enum `MentorTrailStatus`), `submittedAt`, `decidedAt?`; índice `(mentorId, submittedAt)`                       |

Endpoints (respostas: `W/src/features/mentorship/schemas/mentorship.schema.ts`):

| Rota                                          | Acesso | Corpo                                                   | Sucesso                       | Erros                                                                    |
| --------------------------------------------- | ------ | ------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| `GET /mentorship`                             | logado | —                                                       | 200 `mentorshipStateSchema`   | 401                                                                      |
| `POST /mentorship/linkedin`                   | logado | —                                                       | 200 `mentorshipStateSchema`   | 401                                                                      |
| `POST /mentorship/application`                | logado | `applicationFormSchema` do web (`consent: true`)        | 201 `mentorshipStateSchema`   | 422 `invalid_application`, 409 `already_requested`, 409 `retry_too_soon` |
| `GET /mentorship/trail`                       | logado | —                                                       | 200 `mentorTrailStateSchema`  | 401                                                                      |
| `POST /mentorship/trail`                      | logado | `{ name (trim 3–80), career, steps (1–12, trim 1–80) }` | 201 `mentorTrailStateSchema`  | 403 `not_verified`, 422 `invalid_trail`, 409 `trail_in_review`           |
| `GET /admin/reviews`                          | admin  | —                                                       | 200 `{ mentorships, trails }` | 403 `forbidden`                                                          |
| `POST /admin/mentorships/:userId/decision`    | admin  | `{ decision: 'verified' \| 'refused' }`                 | 200 `{ userId, status }`      | 404 `mentorship_not_found`, 409 `not_pending`, 422 `invalid_decision`    |
| `POST /admin/mentor-trails/:trailId/decision` | admin  | `{ decision: 'approved' \| 'adjust' \| 'refused' }`     | 200 `{ id, status }`          | 404 `trail_not_found`, 409 `not_in_review`, 422 `invalid_decision`       |

- Aplicação: `pending` ou `verified` → 409 `already_requested`; `refused` com `retryAvailableAt` → 409 `retry_too_soon`; grava (upsert, `decidedAt: null`) e `Profiles.setConnection(linkedin, url aparada)`. `POST /mentorship/linkedin`: `Profiles.connect(linkedin)`.
- Trilha: status ≠ `verified` → 403 `not_verified`; `career` fora das carreiras publicadas → 422 `invalid_trail`; última trilha em `review` → 409 `trail_in_review` (depois de `approved`, `adjust` ou `refused` pode enviar outra). `GET /mentorship/trail` devolve a última (`career` = `careerId`) ou `{ trail: null }`.
- `GET /admin/reviews`: `mentorships` = pendentes por `submittedAt` asc com `{ userId, name, email, linkedinUrl, jobTitle, reason, submittedAt }`; `trails` = em `review` com `{ id, mentorId, mentorName, name, careerId, steps, submittedAt }` (nomes reais: é tela de admin).

`test/mentorship.ts`: `verifyMentor(testApp, userId: string, at?: Date): Promise<void>` (grava a aplicação pelo `ApplyMentorshipUseCase` do container e decide `verified` pelo `MentorshipDecisions`) e `adminAgent(testApp): Promise<supertest.Agent>` (cria usuário `role: 'admin'` e faz login).

- [x] **Step 1: Testes de `mentorshipState`** — sem registro → `{ status: 'none', submittedAt: null, retryAvailableAt: null, reviewBusinessDays: 5, retryDays: 7 }`; recusado em `2026-10-14T12:00:00Z` com `now` `2026-10-21T11:59:00Z` → `retryAvailableAt: '2026-10-21T12:00:00.000Z'`; com `now` `2026-10-21T12:00:00Z` → `null`; `jobTitle` cai no do perfil e vira `null` quando o do perfil é `''`.
- [x] **Step 2: Rodar `npm test -- src/mentorship src/admin`** — Expected: FAIL.
- [x] **Step 3: Modelos, migração `mentorship` (+ `db:generate`), repositórios, `Mentors`, `MentorshipDecisions`, use-cases.**
- [x] **Step 4: Testes unitários** — cada erro da tabela; aplicação recusada pode ser refeita depois de 7 dias e volta a `pending` com `decidedAt: null`; `decideApplication` de quem não está `pending` → `not_pending`; `Mentors.listVerified` traz `trailsPublished` = trilhas `approved`.
- [x] **Step 5: Integração**

```ts
it('walks an application from none to verified and lets the mentor submit a trail', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const applied = mentorshipStateSchema.parse(
    (await agent.post('/mentorship/application').send(application).expect(201)).body,
  );
  expect(applied).toMatchObject({
    status: 'pending',
    linkedinUrl: 'linkedin.com/in/ana-souza',
    jobTitle: 'Analista',
  });
  await agent.post('/mentorship/application').send(application).expect(409);
  const admin = await adminAgent(testApp);
  await admin
    .post(`/admin/mentorships/${user.id}/decision`)
    .send({ decision: 'verified' })
    .expect(200);
  const trail = mentorTrailStateSchema.parse(
    (
      await agent
        .post('/mentorship/trail')
        .send({ name: 'Minha trilha', career: 'back-end', steps: ['APIs'] })
        .expect(201)
    ).body,
  );
  expect(trail.trail).toMatchObject({ status: 'review', career: 'back-end', steps: ['APIs'] });
  const again = await agent
    .post('/mentorship/trail')
    .send({ name: 'Outra', career: 'back-end', steps: ['x'] })
    .expect(409);
  expect(again.body).toMatchObject({ code: 'trail_in_review' });
});
```

(`application = { linkedinUrl: 'linkedin.com/in/ana-souza', jobTitle: 'Analista', reason: 'Quero ajudar quem começa.', consent: true }`.) E ainda: `consent: false` → 422 `invalid_application`; trilha sem verificação → 403 `not_verified`; `career: 'front-end'` → 422 `invalid_trail`; `steps: []` → 422 `invalid_trail`; admin recusa → `GET /mentorship` com `retryAvailableAt` não nulo e nova aplicação → 409 `retry_too_soon`; usuário comum em `/admin/reviews` → 403 `forbidden`; `GET /admin/reviews` lista o pendente e a trilha em revisão; decisão `adjust` → mentor pode reenviar; `{ decision: 'maybe' }` → 422 `invalid_decision`; `POST /mentorship/prototype` → 404.

- [x] **Step 6: Dtos, controllers, `MentorshipModule` (importa `AuthModule`, `ProfileModule`, `ContentModule`; exporta `Mentors`, `MentorshipDecisions`, `ApplyMentorshipUseCase`, `SubmitMentorTrailUseCase`) e `AdminModule` (importa `MentorshipModule`); registrar no `AppModule`.**
- [x] **Step 7: Rodar `npm run check`** — Expected: verde.
- [x] **Step 8: Commit** — `feat: add mentor applications, mentor trails and admin review decisions`

---

### Task 4: Notificações persistidas (`notifications`)

**Files:**

- Modify: `prisma/schema.prisma`; migração `notifications`
- Create em `src/notifications/`: `notifications.module.ts`, `index.ts`, `notifier.ts` (+ teste)
- `domain/push-quota.ts` (+ teste)
- `interfaces/notification.repository.ts`, `interfaces/notification-preferences.repository.ts`, `interfaces/push-sender.ts`
- `repositories/prisma-notification.repository.ts`, `repositories/prisma-notification-preferences.repository.ts`
- `services/log-push-sender.ts` (+ teste)
- `dtos/notifications.dto.ts`
- `use-cases/`: `get-preferences`, `update-preferences`, `list-notifications`, `mark-notification-read` (+ testes)
- `controllers/notifications.controller.ts`
- Create: `test/fakes/notification-repository.ts`, `test/fakes/notification-preferences-repository.ts`, `test/fakes/push-sender.ts`
- Test: `src/notifications/notifications.int.test.ts`
- Modify: `src/app.module.ts` (`NotificationsModule`)

**Interfaces:**

- Produces (`src/notifications/index.ts`):

```ts
export type NotificationKind = 'streak' | 'community' | 'room' | 'stage';
export type PreferenceKey =
  'dailyReminder' | 'streakAtRisk' | 'communityReplies' | 'studyRooms' | 'mentors';
export interface NotificationInput {
  userId: string;
  kind: NotificationKind;
  preference: PreferenceKey | null;
  title: string;
  body: string;
  dedupeKey: string;
  actorId: string | null;
  at: Date;
}
export interface PushMessage {
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
}
export interface PushSender {
  send(message: PushMessage): Promise<void>;
}
export const PUSH_SENDER: unique symbol;
export class Notifier {
  notify(tx: Tx, input: NotificationInput): Promise<PushMessage | null>;
  deliver(message: PushMessage | null): Promise<void>;
  unreadCount(tx: Tx, userId: string): Promise<number>;
  forgetActor(tx: Tx, actorId: string): Promise<void>;
}
```

- `pushAllowed(pushedToday: number, limit: number): boolean` em `domain/push-quota.ts` (`pushedToday < limit`).
- `notify`: preferência desligada → não grava, `null`; `dedupeKey` repetido para o usuário → não grava, `null` (`createMany skipDuplicates`); senão grava e, se `pushAllowed(pushedToday, productRules.pushPerDay)`, marca `pushedAt = at` e devolve a mensagem; acima do limite grava sem `pushedAt` e devolve `null`. `pushedToday` = notificações do usuário com `pushedAt` no dia SP de `at` (`startOfDay(dayKey(at))` até o dia seguinte). `deliver(null)` não faz nada; erro do `PushSender` vira `warn` `{ event: 'push_failed', userId, kind }`.
- `LogPushSender` loga `info` `{ event: 'push_sent', userId, kind, title }` (nunca o `body`).
- `NotificationPreferencesRepository.find(tx, userId)`: sem linha → padrões `{ dailyReminder: true, streakAtRisk: true, communityReplies: true, studyRooms: true, mentors: false }` e `reminderTime` = `onboarding_profiles.reminder_time` (leitura cruzada) ou `'19:30'`. `save(tx, userId, patch)` por upsert.
- `NotificationRepository { insertIfAbsent(tx, row): Promise<boolean>; markPushed(tx, id, at); countPushedBetween(tx, userId, start, end); list(tx, userId, limit); markRead(tx, userId, id, at): Promise<boolean>; countUnread(tx, userId); deleteByActor(tx, actorId) }`.

Modelos:

| Modelo                                                | Campos                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NotificationPreference` (`notification_preferences`) | `userId` (`@id`, FK cascade), `dailyReminder`, `streakAtRisk`, `communityReplies`, `studyRooms` (`@default(true)`), `mentors` (`@default(false)`), `reminderTime String?`, `updatedAt`                                                                                                    |
| `Notification` (`notifications`)                      | `id`, `userId` (FK cascade, relação `NotificationRecipient`), `actorId?` (FK `User` cascade, relação `NotificationActor`), `kind` (enum `NotificationKind`), `title`, `body`, `dedupeKey`, `createdAt`, `readAt?`, `pushedAt?`; único `(userId, dedupeKey)`; índice `(userId, createdAt)` |

Endpoints (respostas: `W/src/features/profile/schemas/notifications.schema.ts`):

| Rota                               | Corpo                                             | Sucesso                             | Erros                                  |
| ---------------------------------- | ------------------------------------------------- | ----------------------------------- | -------------------------------------- |
| `GET /notifications/preferences`   | —                                                 | 200 `notificationPreferencesSchema` | 401                                    |
| `PATCH /notifications/preferences` | parcial dos 5 booleanos e `reminderTime?: string` | 200 `notificationPreferencesSchema` | 422 `invalid_time`, 422 `invalid_body` |
| `GET /notifications`               | —                                                 | 200 `notificationCenterSchema`      | 401                                    |
| `POST /notifications/:id/read`     | —                                                 | 200 `notificationCenterSchema`      | 404 `not_found`                        |

Preferências: `streakRiskTime: '21:30'` e `maxPerDay: 2` fixos das regras. `reminderTime` validado no use-case com `^([01]\d|2[0-3]):[0-5]\d$` (falha → `invalid_time`). Centro: até 50 itens por `createdAt` desc, `read` = `readAt` não nulo; notificação de outro usuário → 404 `not_found`.

- [x] **Step 1: Testes** — `pushAllowed(1, 2) === true`, `pushAllowed(2, 2) === false`. `Notifier` com fakes e `FakeClock`: preferência `communityReplies: false` → nada gravado e `null`; mesma `dedupeKey` duas vezes → uma linha; três notificações no mesmo dia SP → as duas primeiras com `pushedAt`, a terceira gravada sem `pushedAt` e `null`; a terceira às `2026-10-22T03:01:00Z` (00:01 SP) depois de duas às `2026-10-22T02:30:00Z` (23:30 SP do dia 21) → push permitido; `deliver` com `PushSender` que lança → resolve sem erro e loga `warn`.
- [x] **Step 2: Rodar `npm test -- src/notifications`** — Expected: FAIL. Implementar modelos (migração `notifications` + `db:generate`), repositórios, domínio, `Notifier`, adapter e use-cases — Expected: PASS.
- [x] **Step 3: Integração** — usuário novo: `GET /notifications` → `{ items: [] }` duas vezes seguidas (nada é gerado na leitura); notificação gravada pelo `Notifier` do container → aparece com `read: false`, `POST /notifications/:id/read` → `read: true` e o `GET` seguinte igual; id de outro usuário → 404 `not_found`; preferências padrão `{ mentors: false, reminderTime: '19:30', streakRiskTime: '21:30', maxPerDay: 2 }`; usuário cadastrado com `reminderTime: '07:15'` → `reminderTime: '07:15'`; `PATCH { reminderTime: '25:00' }` → 422 `invalid_time`; `PATCH { mentors: true }` persiste; `PATCH { mentors: 'yes' }` → 422 `invalid_body`.
- [x] **Step 4: Dtos, controller e `NotificationsModule` (provê `PUSH_SENDER` com `LogPushSender`; exporta `Notifier`); registrar no `AppModule`.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: persist notifications with preferences and a daily push cap`

---

### Task 5: Posts, respostas e curtidas (`community`)

**Files:**

- Modify: `prisma/schema.prisma`; migração `community`
- Create em `src/community/`: `community.module.ts`, `index.ts`, `authors.ts` (+ teste), `post-publisher.ts` (+ teste)
- `domain/post-tags.ts`, `domain/excerpt.ts` (+ testes)
- `interfaces/post.repository.ts`, `interfaces/reply.repository.ts`
- `repositories/prisma-post.repository.ts`, `repositories/prisma-reply.repository.ts`
- `dtos/post.dto.ts`
- `use-cases/`: `list-posts`, `publish-post`, `get-post`, `like-post`, `reply-to-post`, `like-reply` (+ testes)
- `controllers/posts.controller.ts`
- Create: `test/fakes/post-repository.ts`, `test/fakes/reply-repository.ts`, `test/community-setup.ts`
- Modify: `test/trail.ts` (`OnboardedOptions` ganha `name?: string`, repassado ao `createUser`)
- Test: `src/community/posts.int.test.ts`
- Modify: `src/app.module.ts` (`CommunityModule`)

**Interfaces:**

- Consumes: `PublicProfiles.identities` (Task 1); `Mentors.verifiedAmong` (Task 3); `Notifier.notify`/`deliver` (Task 4); `CONTENT_REPOSITORY.listCareers`.
- Produces (`src/community/index.ts`): `CommunityModule`, `Authors`, `AuthorView`, `PostPublisher`, `NewPost`.

```ts
export interface AuthorView {
  id: string;
  name: string;
  isMentor: boolean;
  isMe: boolean;
  careerId: string | null;
}
export class Authors {
  viewsFor(tx: Tx, viewerId: string, userIds: readonly string[]): Promise<Map<string, AuthorView>>;
}
export interface NewPost {
  text: string;
  tag: string;
  stickerId: string | null;
}
export class PostPublisher {
  publish(tx: Tx, authorId: string, post: NewPost, at: Date): Promise<string>;
  hasPublished(tx: Tx, userId: string): Promise<boolean>;
}
export interface PostRecord {
  id: string;
  authorId: string;
  text: string;
  tag: string;
  stickerId: string | null;
  createdAt: Date;
  removed: boolean;
  likes: number;
  likedByViewer: boolean;
}
export interface ReplyRecord {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: Date;
  likes: number;
  likedByViewer: boolean;
}
export interface PostRepository {
  create(
    tx: Tx,
    post: {
      id: string;
      authorId: string;
      text: string;
      tag: string;
      stickerId: string | null;
      createdAt: Date;
    },
  ): Promise<void>;
  feed(tx: Tx, viewerId: string, limit: number): Promise<PostRecord[]>;
  find(tx: Tx, viewerId: string, postId: string): Promise<PostRecord | null>;
  existsByAuthor(tx: Tx, authorId: string): Promise<boolean>;
  toggleLike(tx: Tx, postId: string, userId: string): Promise<void>;
}
export interface ReplyRepository {
  create(
    tx: Tx,
    reply: { id: string; postId: string; authorId: string; text: string; createdAt: Date },
  ): Promise<void>;
  listByPosts(tx: Tx, viewerId: string, postIds: readonly string[]): Promise<ReplyRecord[]>;
  find(tx: Tx, viewerId: string, postId: string, replyId: string): Promise<ReplyRecord | null>;
  countByAuthors(tx: Tx, authorIds: readonly string[]): Promise<Map<string, number>>;
  toggleLike(tx: Tx, replyId: string, userId: string): Promise<void>;
}
```

- `Authors.viewsFor`: `PublicProfiles.identities` + `Mentors.verifiedAmong`; `isMe` = id do viewer; conta fechada fica fora do `Map` e o conteúdo dela não é mostrado.
- `allowedTags(publishedCareerIds: readonly string[]): Set<string>` = carreiras publicadas + `'duvida'` + `'conquista'`. `PostPublisher.publish`: texto aparado com 1–1000 e tag permitida, senão `UnprocessableError('invalid_post', ...)`; devolve o id.
- `feed`: posts sem `removedAt`, autor sem `closed_at`, `createdAt` desc, até `feedLimit`; `listByPosts`: autor sem `closed_at`, `createdAt` asc. `toggleLike` apaga se existe, senão cria com `skipDuplicates`.
- `excerpt(text: string, max: number): string` → aparado; acima de `max`, corta em `max` e acrescenta `…`.

Modelos:

| Modelo                      | Campos                                                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `Post` (`posts`)            | `id`, `authorId` (FK `User` cascade), `text`, `tag`, `stickerId?`, `createdAt`, `removedAt?`; índice `(createdAt)`, `(authorId)` |
| `Reply` (`replies`)         | `id`, `postId` (FK cascade), `authorId` (FK `User` cascade), `text`, `createdAt`; índice `(postId, createdAt)`, `(authorId)`     |
| `PostLike` (`post_likes`)   | `postId` (FK cascade), `userId` (FK cascade), `createdAt`; `@@id([postId, userId])`                                              |
| `ReplyLike` (`reply_likes`) | `replyId` (FK cascade), `userId` (FK cascade), `createdAt`; `@@id([replyId, userId])`                                            |

Endpoints (respostas: `W/src/features/community/schemas/post.schema.ts`, com `author.careerId` e `tag` como string; Decisão 4):

| Rota                                                  | Corpo           | Sucesso                | Erros                                     |
| ----------------------------------------------------- | --------------- | ---------------------- | ----------------------------------------- |
| `GET /community/posts`                                | —               | 200 `{ posts }`        | 401                                       |
| `POST /community/posts`                               | `{ text, tag }` | 201 `Post`             | 422 `invalid_post`                        |
| `GET /community/posts/:postId`                        | —               | 200 `PostDetail`       | 404 `post_not_found`                      |
| `POST /community/posts/:postId/like`                  | —               | 200 `{ liked, likes }` | 404 `post_not_found`                      |
| `POST /community/posts/:postId/replies`               | `{ text }`      | 201 `Reply`            | 404 `post_not_found`, 422 `invalid_reply` |
| `POST /community/posts/:postId/replies/:replyId/like` | —               | 200 `{ liked, likes }` | 404 `reply_not_found`                     |

- `Post`: `author` do `Authors`; `sticker` = `stickerId`; `createdAt` ISO; `likes`, `liked`; `replyCount` = respostas visíveis. Detalhe: removido → `{ visibility: 'removed', replies }`; senão `{ visibility: 'visible', post, replies }` (o `hidden` entra na Task 6). Curtir ou responder post removido → 404 `post_not_found`.
- Resposta: texto aparado 1–1000, senão 422 `invalid_reply`. Se o autor do post não é quem respondeu: `Notifier.notify({ userId: post.authorId, kind: 'community', preference: 'communityReplies', title: '<nome> respondeu sua conversa', body: '“<excerpt(texto, 80)>”', dedupeKey: 'reply:<replyId>', actorId: replier, at })`, com `<nome>` = `Authors.viewsFor(tx, post.authorId, [replier]).name` (privacidade vista pelo autor); `deliver` depois do commit.

`test/community-setup.ts`: `communityKit()` com fakes de posts, respostas, `PublicProfiles` e `Mentors` falsos e um `Notifier` sobre os fakes da Task 4.

- [x] **Step 1: Testes de domínio** — `allowedTags(['back-end', 'cloud'])` contém `cloud`, `duvida`, `conquista` e não contém `front-end`; `excerpt('  abc  ', 80) === 'abc'`; texto de 81 caracteres → 80 caracteres + `…`.
- [x] **Step 2: Rodar `npm test -- src/community`** — Expected: FAIL. Implementar modelos (migração `community` + `db:generate`), repositórios, `Authors`, `PostPublisher`, use-cases — Expected: PASS.
- [x] **Step 3: Testes unitários** — `PublishPostUseCase` com `'   '` ou 1001 caracteres ou tag `front-end` → `invalid_post`; resposta de outra pessoa grava notificação com `dedupeKey: 'reply:<id>'` e título com o nome que o autor vê; resposta no próprio post não notifica; curtir duas vezes volta a `{ liked: false, likes: 0 }`.
- [x] **Step 4: Integração**

```ts
it('publishes, replies and notifies the post author', async () => {
  const { agent: ana } = await onboardedAgent(testApp);
  const { agent: bia } = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const post = postSchema.parse(
    (
      await ana
        .post('/community/posts')
        .send({ text: '  Dúvida sobre APIs  ', tag: 'duvida' })
        .expect(201)
    ).body,
  );
  expect(post).toMatchObject({
    text: 'Dúvida sobre APIs',
    tag: 'duvida',
    sticker: null,
    likes: 0,
    replyCount: 0,
    author: { isMe: true, careerId: 'back-end' },
  });
  await bia
    .post(`/community/posts/${post.id}/replies`)
    .send({ text: 'Servidor é a máquina.' })
    .expect(201);
  const detail = postDetailSchema.parse(
    (await ana.get(`/community/posts/${post.id}`).expect(200)).body,
  );
  expect(detail).toMatchObject({ visibility: 'visible', post: { replyCount: 1 } });
  const center = notificationCenterSchema.parse((await ana.get('/notifications').expect(200)).body);
  expect(center.items[0]).toMatchObject({
    kind: 'community',
    title: 'Bia respondeu sua conversa',
    read: false,
  });
});
```

E ainda: feed em ordem decrescente; `tag: 'front-end'` → 422 `invalid_post`; texto de 1001 → 422; post inexistente → 404 `post_not_found`; curtir → `{ liked: true, likes: 1 }`, de novo → `{ liked: false, likes: 0 }`; curtir resposta inexistente → 404 `reply_not_found`; resposta vazia → 422 `invalid_reply`; `markClosed` do autor → post some do feed dos outros; `communityReplies: false` no autor → nenhuma notificação.

- [x] **Step 5: Dtos, controller e `CommunityModule` (importa `AuthModule`, `ProfileModule`, `MentorshipModule`, `NotificationsModule`, `ContentModule`; exporta `Authors`, `PostPublisher`); registrar no `AppModule`.**
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: add community posts, replies, likes and reply notifications`

---

### Task 6: Denúncias e bloqueios (`community`)

**Files:**

- Modify: `prisma/schema.prisma`; migração `moderation`
- Create em `src/community/`: `moderation.ts` (+ teste), `domain/visibility.ts` (+ teste), `interfaces/report.repository.ts`, `interfaces/block.repository.ts`, `repositories/prisma-report.repository.ts`, `repositories/prisma-block.repository.ts`, `dtos/moderation.dto.ts`, `use-cases/report-content`, `use-cases/block-person` (+ testes), `controllers/moderation.controller.ts`
- Modify: use-cases da Task 5 (`list-posts`, `get-post`, `like-post`, `reply-to-post`, `like-reply`) e seus testes; `src/community/index.ts`; `community.module.ts`
- Create: `test/fakes/report-repository.ts`, `test/fakes/block-repository.ts`
- Test: `src/community/moderation.int.test.ts`

**Interfaces:**

- Produces (`src/community/index.ts`): `Moderation`, `HiddenContent`.

```ts
export interface HiddenContent {
  blockedUserIds: ReadonlySet<string>;
  posts: ReadonlySet<string>;
  replies: ReadonlySet<string>;
  rooms: ReadonlySet<string>;
}
export class Moderation {
  hiddenFor(tx: Tx, viewerId: string): Promise<HiddenContent>;
  blockedBy(tx: Tx, viewerId: string): Promise<string[]>;
  hasBlocked(tx: Tx, blockerId: string, blockedId: string): Promise<boolean>;
  unblock(tx: Tx, viewerId: string, personId: string): Promise<boolean>;
}
export type ReportTargetType = 'post' | 'reply' | 'room' | 'member';
export type ReportReason = 'spam' | 'offensive' | 'misinformation' | 'inappropriate' | 'other';
export interface ReportRepository {
  insertIfAbsent(
    tx: Tx,
    report: {
      id: string;
      reporterId: string;
      targetType: ReportTargetType;
      targetId: string;
      reason: ReportReason;
      createdAt: Date;
    },
  ): Promise<void>;
  reportedBy(
    tx: Tx,
    reporterId: string,
  ): Promise<{ targetType: ReportTargetType; targetId: string }[]>;
  targetExists(tx: Tx, targetType: ReportTargetType, targetId: string): Promise<boolean>;
}
export interface BlockRepository {
  insertIfAbsent(tx: Tx, blockerId: string, blockedId: string, at: Date): Promise<void>;
  blockedBy(tx: Tx, blockerId: string): Promise<string[]>;
  remove(tx: Tx, blockerId: string, blockedId: string): Promise<boolean>;
}
```

- `domain/visibility.ts`: `postVisibility(post: { authorId: string; id: string; removed: boolean }, hidden: HiddenFacts): 'visible' | 'removed' | 'hidden'` (bloqueado ou denunciado → `hidden`, antes de `removed`); `isReplyVisible(reply: { id: string; authorId: string }, hidden: HiddenFacts): boolean`. `HiddenFacts` declarado no próprio domínio com os mesmos campos de `HiddenContent`.
- `targetExists`: `post`/`reply` nas tabelas do módulo; `member` = usuário sem `closed_at`; `room` devolve `false` até a Task 8.
- `blockedBy` ordena por `createdAt` asc e ignora contas fechadas.

Modelos:

| Modelo               | Campos                                                                                                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Report` (`reports`) | `id`, `reporterId` (FK `User` cascade), `targetType` (enum `ReportTargetType`), `targetId`, `reason` (enum `ReportReason`), `createdAt`; único `(reporterId, targetType, targetId)` |
| `Block` (`blocks`)   | `blockerId` (FK `User` cascade, relação `BlocksMade`), `blockedId` (FK `User` cascade, relação `BlocksReceived`), `createdAt`; `@@id([blockerId, blockedId])`                       |

Endpoints:

| Rota                      | Corpo                              | Sucesso            | Erros                                        |
| ------------------------- | ---------------------------------- | ------------------ | -------------------------------------------- |
| `POST /community/reports` | `{ targetType, targetId, reason }` | 201 `{ ok: true }` | 422 `invalid_report`, 404 `target_not_found` |
| `POST /community/blocks`  | `{ userId }`                       | 201 `{ ok: true }` | 422 `invalid_block`, 404 `person_not_found`  |

Aplicação nos use-cases da Task 5 (todos chamam `Moderation.hiddenFor` uma vez por requisição):

- Feed: tira posts `hidden`; `replyCount` só conta respostas visíveis.
- Detalhe: `hidden` → `{ visibility: 'hidden' }` (nada mais); respostas filtradas por `isReplyVisible`.
- Curtir post `hidden` ou responder nele → 404 `post_not_found`; curtir resposta invisível → 404 `reply_not_found`.
- Notificação de resposta: não grava se o autor do post bloqueou quem respondeu (`hasBlocked`).
- Bloquear a si mesmo ou sem `userId` → 422 `invalid_block`; pessoa inexistente ou fechada → 404 `person_not_found`; repetido → 201 sem nova linha. Denúncia repetida → 201 sem nova linha.

- [x] **Step 1: Testes de `visibility`** — autor bloqueado → `hidden`; post denunciado → `hidden`; removido sem bloqueio → `removed`; removido e denunciado → `hidden`; resposta de bloqueado → invisível; resposta denunciada → invisível.
- [x] **Step 2: Rodar `npm test -- src/community`** — Expected: FAIL. Implementar modelos (migração `moderation` + `db:generate`), repositórios, `Moderation`, use-cases novos e ajustes — Expected: PASS (testes da Task 5 atualizados para o novo construtor).
- [x] **Step 3: Integração**

```ts
it('hides a blocked person only for whoever blocked', async () => {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const caio = await onboardedAgent(testApp, { email: 'caio@nortly.dev', name: 'Caio' });
  const post = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  const thread = postSchema.parse(
    (await caio.agent.post('/community/posts').send({ text: 'Fio', tag: 'duvida' }).expect(201))
      .body,
  );
  await bia.agent
    .post(`/community/posts/${thread.id}/replies`)
    .send({ text: 'Resposta da Bia' })
    .expect(201);
  await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.map((p) => p.id)).toEqual([thread.id]);
  expect(feed.posts[0]?.replyCount).toBe(0);
  expect(
    postDetailSchema.parse((await ana.agent.get(`/community/posts/${post.id}`).expect(200)).body),
  ).toEqual({ visibility: 'hidden' });
  await ana.agent.post(`/community/posts/${post.id}/like`).expect(404);
  const caioFeed = postListSchema.parse(
    (await caio.agent.get('/community/posts').expect(200)).body,
  );
  expect(caioFeed.posts).toHaveLength(2);
});
```

E ainda: Bia responde no post da Ana depois do bloqueio → Ana sem notificação; denunciar post → `hidden` só para quem denunciou; denunciar resposta → some só para quem denunciou e `replyCount` cai só para ele; `reason: 'boring'` → 422 `invalid_report`; post inexistente → 404 `target_not_found`; bloquear a si mesmo → 422 `invalid_block`; id inexistente → 404 `person_not_found`; bloquear duas vezes → uma linha em `blocks`.

- [x] **Step 4: Dtos, controller; `Moderation` exportado no `index.ts` e no `CommunityModule`.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add reports and one-way blocks applied to every community read`

---

### Task 7: Mentores públicos e pessoas (`community`)

**Files:**

- Create em `src/community/`: `mentor-views.ts` (+ teste), `domain/mentor-links.ts` (+ teste), `interfaces/mentor-directory.repository.ts`, `repositories/prisma-mentor-directory.repository.ts`, `dtos/people.dto.ts`, `use-cases/list-mentors`, `use-cases/get-person` (+ testes), `controllers/people.controller.ts`
- Create: `test/fakes/mentor-directory-repository.ts`
- Test: `src/community/people.int.test.ts`

**Interfaces:**

- Consumes: `Mentors.listVerified`, `Mentors.find` (Task 3); `PublicProfiles.identities`, `PublicProfiles.privacyOf`, `Profiles.find` (Task 1); `Moderation.hiddenFor` (Task 6); `XpLedger.totals`, `StudyDays.streak`; `ReplyRepository.countByAuthors` (Task 5).
- Produces:

```ts
export interface MentorStats {
  helpedCount: number;
  recommendations: { title: string; stage: string }[];
}
export interface MentorDirectoryRepository {
  statsOf(tx: Tx, mentorIds: readonly string[]): Promise<Map<string, MentorStats>>;
}
export interface MentorView {
  id: string;
  name: string;
  title: string;
  careerId: string | null;
  bio: string;
  level: number | null;
  streakDays: number | null;
  links: { kind: 'linkedin' | 'github'; handle: string }[];
  helpedCount: number;
  trailsPublished: number;
  answers: number;
  recommendations: { title: string; stage: string }[];
}
export class MentorViews {
  list(tx: Tx, viewerId: string, at: Date): Promise<MentorView[]>;
  one(tx: Tx, viewerId: string, mentorId: string, at: Date): Promise<MentorView | null>;
}
```

- `statsOf` (leitura cruzada de `stage_recommendations`, `stages`, `careers`, `recommendation_feedback`): `helpedCount` = linhas `helped = true` nas recomendações do mentor; `recommendations` = `{ title: materialTitle, stage: '<nome da carreira> · Etapa <index>' }` por carreira e `index`.
- `mentorLinks(connections: { linkedin: string | null; github: string | null }, privacy: { showLinkedin: boolean; showGithub: boolean }): { kind; handle }[]`: LinkedIn sem `https://`, `www.` e `linkedin.com/in/` e sem `/` final (`linkedin.com/in/carla-menezes` → `carla-menezes`); GitHub como gravado (`@carla-menezes`).
- `MentorView` aplica a Decisão 3; o próprio mentor se vê sem as ocultações. `answers` = respostas dele. Mentor bloqueado pelo viewer ou com conta fechada fica fora da lista; `profileVisible: false` não tira da lista (Decisão 2).

Endpoints (respostas: `W/src/features/community/schemas/mentor.schema.ts` e `person.schema.ts`, com os campos nuláveis da Decisão 3):

| Rota                              | Sucesso             | Erros                  |
| --------------------------------- | ------------------- | ---------------------- |
| `GET /community/mentors`          | 200 `{ mentors }`   | 401                    |
| `GET /community/people/:personId` | 200 `PersonProfile` | 404 `person_not_found` |

`GET /community/people/:id`: inexistente, fechada ou bloqueada por mim → 404; mentor verificado com `profileVisible` → `{ visibility: 'public', mentor }`; senão `{ visibility: 'private', id, name }` com o nome de `PublicProfiles`.

- [x] **Step 1: Testes de `mentorLinks`** — as duas conexões e flags ligadas → dois links; `showGithub: false` → só LinkedIn; `https://www.linkedin.com/in/carla-menezes/` → `carla-menezes`; conexão `null` → sem link.
- [x] **Step 2: Rodar `npm test -- src/community`** — Expected: FAIL. Implementar repositório, `MentorViews`, use-cases — Expected: PASS.
- [x] **Step 3: Testes unitários** — `showLevelStreak: false` → `level: null`, `streakDays: null`; `showJobTitle: false` → `title: ''`; `showCareer: false` → `careerId: null`; `profileVisible: false` → continua na lista e `one` devolve `null` (perfil oculto); o próprio mentor vê tudo.
- [x] **Step 4: Integração** — a mentora do catálogo de teste (`testMentor`, Carla) é verificada com `verifyMentor`, matriculada no `back-end` e conecta LinkedIn e GitHub; dois usuários marcam "ajudou" na recomendação de `be-s1`; Carla responde um post → `GET /community/mentors` traz `{ name: 'Carla Menezes', careerId: 'back-end', helpedCount: 2, answers: 1, trailsPublished: 0, recommendations: [{ stage: 'Back-end · Etapa 1' }], links: [{ kind: 'linkedin', handle: 'carla-menezes' }, { kind: 'github', handle: '@carla-menezes' }] }`; Carla desliga `showGithub` e `showLevelStreak` → só LinkedIn e `level: null`; quem bloqueou Carla não a vê e `GET /community/people/<carla>` → 404; pessoa comum → `{ visibility: 'private', name }`; Carla com `showAvatar: false` → continua em `/community/mentors` e `GET /community/people/<carla>` → `{ visibility: 'private', name: 'Carla Menezes' }`; `markClosed` → 404.
- [x] **Step 5: Controller e registro dos providers no `CommunityModule` (importa `ProgressModule`).**
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: add public mentor directory and person profiles with privacy`

---

### Task 8: Salas de estudo: criar, listar, detalhe, lembrar e cancelar (`rooms`)

**Files:**

- Modify: `src/common/sao-paulo-time.ts` (+ teste), `src/common/app-error.ts` (+ teste: `GoneError`)
- Modify: `prisma/schema.prisma`; migração `rooms`
- Create em `src/rooms/`: `rooms.module.ts`, `index.ts`, `room-views.ts` (+ teste)
- `domain/room-schedule.ts` (+ teste)
- `interfaces/room.repository.ts`, `interfaces/room-presence.repository.ts`, `interfaces/room-reminder.repository.ts`
- `repositories/prisma-room.repository.ts`, `repositories/prisma-room-presence.repository.ts`, `repositories/prisma-room-reminder.repository.ts`
- `dtos/room.dto.ts`
- `use-cases/`: `list-rooms`, `create-room`, `get-room`, `toggle-room-reminder`, `cancel-room` (+ testes)
- `controllers/rooms.controller.ts`
- Modify: `src/community/repositories/prisma-report.repository.ts` (`targetExists('room')` lê `study_rooms`)
- Create: `test/fakes/room-repository.ts`, `test/fakes/room-presence-repository.ts`, `test/fakes/room-reminder-repository.ts`, `test/rooms-setup.ts`, `test/rooms.ts`
- Test: `src/rooms/rooms.int.test.ts`
- Modify: `src/app.module.ts` (`RoomsModule`)

**Interfaces:**

- Consumes: `Authors.viewsFor`, `Moderation.hiddenFor` (Tasks 5 e 6); `CONTENT_REPOSITORY.listCareers`.
- Produces (`src/common`): `timeKey(at: Date): string` (`HH:MM` em SP); `atDayTime(day: string, time: string): Date` (instante de `day` às `time` em SP, sobre `startOfDay`); `class GoneError extends AppError` (`status 410`, `constructor(code: string, message: string)`).
- Produces (`src/rooms/domain/room-schedule.ts`):

```ts
export type RoomPhase = 'scheduled' | 'live' | 'ended';
export function roomPhase(startsAt: Date, now: Date, liveMinutes: number): RoomPhase;
export function roomEndsAt(startsAt: Date, liveMinutes: number): Date;
export function focusEndsAt(
  startsAt: Date,
  focusMinutes: number,
  now: Date,
  liveMinutes: number,
): Date;
export function roomLabel(
  startsAt: Date,
  now: Date,
): { day: 'today' | 'tomorrow'; time: string; slot: 'now' | 'tonight' | 'tomorrow' };
export function listStatus(
  phase: RoomPhase,
  studyingCount: number,
  capacity: number,
  joined: boolean,
): 'live' | 'scheduled' | 'full';
```

- `focusEndsAt`: agendada → `startsAt + foco`; ao vivo → `startsAt + (floor((now − startsAt) / foco) + 1) × foco`, limitado a `roomEndsAt`. `roomLabel`: `time` = `timeKey(startsAt)` com `:` trocado por `h`; `day` = `dayKey(startsAt) > dayKey(now) ? 'tomorrow' : 'today'`; `slot` = `now` quando ao vivo, `tomorrow` quando `day` é amanhã, senão `tonight`. `listStatus`: agendada → `scheduled`; ao vivo e `!joined && studyingCount >= capacity` → `full`; senão `live`.
- Repositórios:

```ts
export interface RoomRecord {
  id: string;
  name: string;
  careerId: string;
  creatorId: string;
  startsAt: Date;
  focusMinutes: 25 | 50;
  capacity: number;
  cancelledAt: Date | null;
}
export interface RoomRepository {
  create(tx: Tx, room: RoomRecord & { createdAt: Date }): Promise<void>;
  find(tx: Tx, roomId: string): Promise<RoomRecord | null>;
  lock(tx: Tx, roomId: string): Promise<RoomRecord | null>;
  listOpen(tx: Tx, startedAfter: Date): Promise<RoomRecord[]>;
  cancel(tx: Tx, roomId: string, at: Date): Promise<void>;
}
export interface RoomPresenceRecord {
  userId: string;
  roomId: string;
  joinedAt: Date;
  streakCounted: boolean;
}
export interface RoomPresenceRepository {
  listByRooms(tx: Tx, roomIds: readonly string[]): Promise<RoomPresenceRecord[]>;
  findByUser(tx: Tx, userId: string): Promise<RoomPresenceRecord | null>;
  enter(tx: Tx, presence: { userId: string; roomId: string; joinedAt: Date }): Promise<void>;
  leave(tx: Tx, userId: string, roomId: string): Promise<void>;
  clearRoom(tx: Tx, roomId: string): Promise<void>;
  markCounted(tx: Tx, userId: string, roomId: string): Promise<boolean>;
  recordVisit(tx: Tx, roomId: string, userId: string, at: Date): Promise<void>;
  hasVisited(tx: Tx, userId: string): Promise<boolean>;
}
export interface RoomReminderRepository {
  listByRooms(tx: Tx, roomIds: readonly string[]): Promise<{ roomId: string; userId: string }[]>;
  add(tx: Tx, roomId: string, userId: string, at: Date): Promise<void>;
  toggle(tx: Tx, roomId: string, userId: string, at: Date): Promise<boolean>;
}
```

- `lock` usa `$queryRaw` `select ... from study_rooms where id = ${roomId} for update` (como o refresh token, ADR 0001). `listOpen(startedAfter)`: `startsAt > startedAfter`, `cancelledAt` nulo, criador sem `closed_at`. `listByRooms` (presenças e lembretes) ignora contas fechadas. Os métodos de presença ficam prontos aqui; os fluxos de entrar e minutos são da Task 9.
- `RoomViews` (helper da raiz): `summaries(tx, viewerId, rooms: RoomRecord[], now): Promise<RoomSummary[]>` e `detail(tx, viewerId, room: RoomRecord, now): Promise<RoomDetail>`; `hiddenFor` e `viewsFor` uma vez por chamada. `participants` = presenças da sala menos bloqueados, cada uma com `minutes = floor((now − joinedAt) / 60 s)`, `isMentor` e `isMe` do `AuthorView`, nome de `Authors`; `studyingCount` = todas as presenças; `interested` = lembretes menos bloqueados, `{ id, name }`; `interestedCount` = tamanho de `interested`; `creatorName` do `Authors`; `reminded`, `joined`; `streakMinutes: 15`; `session` = minha presença nesta sala (`{ joinedAt, streakCounted }`) ou `null`; `status` = `cancelled` quando cancelada, senão `listStatus`.

Modelos:

| Modelo                            | Campos                                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `StudyRoom` (`study_rooms`)       | `id`, `name`, `careerId` (FK `Career`), `creatorId` (FK `User` cascade), `startsAt`, `focusMinutes Int`, `capacity Int`, `cancelledAt?`, `createdAt`; índice `(startsAt)` |
| `RoomReminder` (`room_reminders`) | `roomId` (FK cascade), `userId` (FK cascade), `createdAt`; `@@id([roomId, userId])`                                                                                       |
| `RoomPresence` (`room_presences`) | `userId` (`@id`, FK cascade), `roomId` (FK cascade), `joinedAt`, `streakCounted Boolean @default(false)`; índice `(roomId)`                                               |
| `RoomVisit` (`room_visits`)       | `roomId` (FK cascade), `userId` (FK cascade), `firstJoinedAt`; `@@id([roomId, userId])`                                                                                   |

Endpoints (respostas: `W/src/features/community/schemas/room.schema.ts`, `careerId` como string):

| Rota                                   | Corpo                                                     | Sucesso            | Erros                                      |
| -------------------------------------- | --------------------------------------------------------- | ------------------ | ------------------------------------------ |
| `GET /community/rooms`                 | —                                                         | 200 `{ rooms }`    | 401                                        |
| `POST /community/rooms`                | `{ name (trim 3–60), careerId, day, time, focusMinutes }` | 201 `RoomSummary`  | 422 `invalid_room`                         |
| `GET /community/rooms/:roomId`         | —                                                         | 200 `RoomDetail`   | 404 `room_not_found`                       |
| `POST /community/rooms/:roomId/remind` | —                                                         | 200 `{ reminded }` | 404 `room_not_found`, 410 `room_cancelled` |
| `POST /community/rooms/:roomId/cancel` | —                                                         | 200 `{ ok: true }` | 404 `room_not_found`, 403 `not_creator`    |

- Criar: `time` casa `^([01]\d|2[0-3]):[0-5]\d$`; `focusMinutes` 25 ou 50; `careerId` publicada; `startsAt = atDayTime(day === 'today' ? dayKey(now) : addDays(dayKey(now), 1), time)`; `roomPhase === 'ended'` → 422 `invalid_room`; `capacity: 8`; o criador entra em `room_reminders`.
- Listar: `listOpen(now − 120 min)`, sem salas `hidden` para mim nem de criador bloqueado; ao vivo primeiro, depois por `startsAt` asc.
- Detalhe, lembrar e cancelar: sala inexistente, encerrada, de criador bloqueado ou denunciada por mim → 404 `room_not_found`. Lembrar sala cancelada → 410 `room_cancelled`. Cancelar: só o criador (403 `not_creator`); repetido → 200; grava `cancelledAt` e `clearRoom`.
- `test/rooms.ts`: `insertRoom(testApp, input: { creatorId: string; startsAt: Date; careerId?: string; name?: string; focusMinutes?: 25 | 50 }): Promise<string>` e `backdatePresence(testApp, userId: string, minutes: number): Promise<void>` (Task 9).

- [x] **Step 1: Testes de tempo e agenda**

```ts
expect(timeKey(new Date('2026-10-21T22:30:00Z'))).toBe('19:30');
expect(atDayTime('2026-10-21', '19:30')).toEqual(new Date('2026-10-21T22:30:00.000Z'));
const start = new Date('2026-10-21T22:00:00Z');
expect(roomPhase(start, new Date('2026-10-21T21:59:00Z'), 120)).toBe('scheduled');
expect(roomPhase(start, start, 120)).toBe('live');
expect(roomPhase(start, new Date('2026-10-22T00:00:00Z'), 120)).toBe('ended');
expect(focusEndsAt(start, 25, new Date('2026-10-21T22:30:00Z'), 120)).toEqual(
  new Date('2026-10-21T22:50:00Z'),
);
expect(focusEndsAt(start, 25, start, 120)).toEqual(new Date('2026-10-21T22:25:00Z'));
expect(roomLabel(start, new Date('2026-10-21T15:00:00Z'))).toEqual({
  day: 'today',
  time: '19h00',
  slot: 'tonight',
});
expect(roomLabel(start, new Date('2026-10-20T15:00:00Z'))).toMatchObject({
  day: 'tomorrow',
  slot: 'tomorrow',
});
expect(listStatus('live', 8, 8, false)).toBe('full');
expect(listStatus('live', 8, 8, true)).toBe('live');
```

- [x] **Step 2: Rodar `npm test -- src/common src/rooms`** — Expected: FAIL. Implementar tempo, `GoneError`, domínio, modelos (migração `rooms` + `db:generate`), repositórios, `RoomViews`, use-cases — Expected: PASS.
- [x] **Step 3: Testes unitários** com fakes e `FakeClock` — criar hoje 19:30 às 18:00 SP → `{ day: 'today', slot: 'tonight', status: 'scheduled', reminded: true, interestedCount: 1 }`; criar hoje com horário de 3 h atrás → `invalid_room`; `careerId: 'front-end'` → `invalid_room`; cancelar por outro → `not_creator`; lembrar duas vezes → `true`, depois `false`.
- [x] **Step 4: Integração** — sala ao vivo inserida com `insertRoom` 10 min atrás aparece com `status: 'live'`, `slot: 'now'`; sala que começou há 121 min some da lista e `GET` → 404 `room_not_found`; sala criada por `POST` aparece para outro usuário com `creatorName` do criador; criador com `showAvatar: false` → `creatorName` continua o nome real; quem bloqueou o criador não vê a sala e o `GET` → 404; denunciar a sala (`targetType: 'room'`) → some só para quem denunciou; cancelar → `GET` com `status: 'cancelled'`, sai da lista, lembrar → 410 `room_cancelled`; `{ time: '7:30' }` → 422 `invalid_room`.
- [x] **Step 5: Controller e `RoomsModule` (importa `AuthModule`, `CommunityModule`, `ProgressModule`, `ContentModule`); registrar no `AppModule`.**
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: add scheduled and live study rooms with reminders and cancellation`

---

### Task 9: Presença na sala e minutos que contam streak (`rooms`)

**Files:**

- Create em `src/rooms/`: `room-facts.ts` (+ teste), `use-cases/join-room`, `use-cases/leave-room`, `use-cases/record-room-minutes` (+ testes)
- Modify: `src/rooms/controllers/rooms.controller.ts`, `src/rooms/index.ts`, `src/rooms/rooms.module.ts`, `test/rooms.ts`
- Test: `src/rooms/presence.int.test.ts`

**Interfaces:**

- Consumes: `RoomRepository.lock`, `RoomPresenceRepository`, `RoomViews` (Task 8); `StudyDays.record`/`streak` (Plano 2; `kind: 'room'` já existe).
- Produces (`src/rooms/index.ts`): `RoomsModule`, `RoomFacts`, `SummaryRoom`.

```ts
export interface SummaryRoom {
  id: string;
  name: string;
  time: string;
  participants: number;
}
export class RoomFacts {
  hasJoined(tx: Tx, userId: string): Promise<boolean>;
  pickForSummary(
    tx: Tx,
    viewerId: string,
    careerId: string | null,
    at: Date,
  ): Promise<SummaryRoom | null>;
}
```

- `pickForSummary`: só salas ao vivo e visíveis para mim; primeiro a sala em que estou; senão a de vaga (`presenças < capacidade`) ordenada por carreira igual à minha, depois mais presenças, depois `startsAt`; `null` se nenhuma. `time` no formato `19h30`; `participants` = presenças.

Endpoints:

| Rota                                          | Sucesso                             | Erros                                                                               |
| --------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------- |
| `POST /community/rooms/:roomId/join`          | 200 `RoomDetail`                    | 404 `room_not_found`, 410 `room_cancelled`, 409 `room_not_started`, 409 `room_full` |
| `POST /community/rooms/:roomId/leave`         | 200 `{ ok: true }`                  | —                                                                                   |
| `POST /community/rooms/:roomId/study-minutes` | 200 `{ streakCounted, streakDays }` | 409 `not_in_room`                                                                   |

`JoinRoomUseCase`, numa transação:

1. `rooms.lock(roomId)`; inexistente, encerrada ou escondida para mim → 404; cancelada → 410; agendada → 409 `room_not_started`.
2. Minha presença já é desta sala → devolve o detalhe sem mexer em `joinedAt`.
3. Presenças da sala ≥ capacidade → 409 `room_full`.
4. `presences.enter` (troca a sala anterior, `joinedAt = now`, `streakCounted = false`), `recordVisit`, devolve o detalhe.

`LeaveRoomUseCase`: `leave(userId, roomId)`; sempre `{ ok: true }`.

`RecordRoomMinutesUseCase`, numa transação: presença minha nesta sala (senão 409 `not_in_room`); `elapsed = min(now, roomEndsAt) − joinedAt`; se `elapsed ≥ roomStreakSeconds` e `markCounted` devolveu `true` → `StudyDays.record({ kind: 'room', occurredAt: now, activeSeconds: floor(elapsed / 1000) })` e `streakDays` do resultado; senão `streakDays = StudyDays.streak(now).current`. `streakCounted = presença.streakCounted || contou agora`. Sem XP.

- [x] **Step 1: Testes unitários** com fakes e `FakeClock`
  - Entrar em sala agendada → `room_not_started`; cancelada → `GoneError` `room_cancelled`; cheia (8 presenças de outros) → `room_full`; já presente → `joinedAt` igual ao da primeira entrada.
  - Entrar na B estando na A → A sem a minha presença.
  - Minutos: entrada às 19:00, chamada às 19:14 → `{ streakCounted: false, streakDays: 0 }`; às 19:15 → `{ streakCounted: true, streakDays: 1 }` e uma atividade `room` com `activeSeconds: 900`; de novo às 19:20 → `streakCounted: true` e ainda uma atividade.
  - Sair às 19:16 e voltar às 19:17 → chamada às 19:30 → `streakCounted: false` (13 min).
  - Sala de 19:00 (120 min), entrada às 20:50, chamada às 21:10 → `streakCounted: false` (10 min até o fim).
  - Fora da sala → `ConflictError` `not_in_room`.
  - `pickForSummary`: prefere a sala em que estou; sem presença, prefere vaga na minha carreira; sala cheia e sala de criador bloqueado nunca são escolhidas.
- [x] **Step 2: Rodar `npm test -- src/rooms`** — Expected: FAIL. Implementar use-cases e `RoomFacts` — Expected: PASS.
- [x] **Step 3: Integração**

```ts
it('never lets a room go over capacity', async () => {
  const roomId = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(5) });
  const agents = await Promise.all(
    range(9).map((i) => onboardedAgent(testApp, { email: `p${i}@nortly.dev` })),
  );
  const statuses = await Promise.all(
    agents.map(({ agent }) => agent.post(`/community/rooms/${roomId}/join`).then((r) => r.status)),
  );
  expect(statuses.filter((s) => s === 200)).toHaveLength(8);
  expect(statuses.filter((s) => s === 409)).toHaveLength(1);
  expect(await countPresences(testApp, roomId)).toBe(8);
});

it('counts the streak once after fifteen real minutes', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const roomId = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(30) });
  await agent.post(`/community/rooms/${roomId}/join`).expect(200);
  await backdatePresence(testApp, user.id, 14);
  expect(
    studyMinutesResultSchema.parse(
      (await agent.post(`/community/rooms/${roomId}/study-minutes`).expect(200)).body,
    ),
  ).toEqual({ streakCounted: false, streakDays: 0 });
  await backdatePresence(testApp, user.id, 15);
  const results = await Promise.all(
    [1, 2].map(() => agent.post(`/community/rooms/${roomId}/study-minutes`)),
  );
  expect(results.map((r) => studyMinutesResultSchema.parse(r.body).streakCounted)).toEqual([
    true,
    true,
  ]);
  expect(await countActivities(testApp, user.id, 'room')).toBe(1);
  expect(
    progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body).streak.current,
  ).toBe(1);
});
```

(`creator` é um usuário onboarded criado no `beforeEach`; `minutesAgo`, `range`, `countPresences` e `countActivities` ficam em `test/rooms.ts`; `backdatePresence(…, n)` grava `joinedAt = agora − n min`.) E ainda: entrar em sala agendada → 409 `room_not_started`; `leave` e depois `study-minutes` → 409 `not_in_room`; detalhe com a minha presença → `session.streakCounted` e `participants` com `isMe: true`; participante bloqueado por mim fica fora de `participants` mas conta em `studyingCount`; entrar na B tira da A (`studyingCount` da A cai).

- [x] **Step 4: Rotas no controller; `RoomFacts` exportado no `index.ts` e no `RoomsModule`.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add room presence, capacity lock and server-timed study minutes`

---

### Task 10: Figurinhas de comunidade e compartilhar (`album`)

**Files:**

- Create: `src/album/community-facts.ts` (+ teste), `src/album/use-cases/share-sticker.use-case.ts` (+ teste)
- Delete: `src/album/services/no-community-facts-reader.ts`
- Modify: `src/album/album.module.ts`, `src/album/controllers/album.controller.ts`, `src/album/dtos/album.dto.ts`
- Test: `src/album/album.int.test.ts`

**Interfaces:**

- Consumes: `PostPublisher.publish`/`hasPublished` (Task 5); `RoomFacts.hasJoined` (Task 9); `AlbumBuilder.sync`, `isStickerId` (Plano 2).
- Produces: `LiveCommunityFacts implements CommunityFactsReader` (`factsOf` = `{ joinedStudyRoom: RoomFacts.hasJoined, publishedPost: PostPublisher.hasPublished }`), registrado em `COMMUNITY_FACTS_READER`. `ShareStickerUseCase.execute(userId: string, stickerId: string, text: string): Promise<{ postId: string }>`.

`POST /album/stickers/:stickerId/share` com `{ text }` → 201 `shareResultSchema` (`{ postId }`). Ordem do mock: id fora de `stickerIds` → 404 `sticker_not_found`; `AlbumBuilder.sync` sem a figurinha → 409 `sticker_locked`; `PostPublisher.publish({ text, tag: 'conquista', stickerId })` → 422 `invalid_post` para texto vazio ou > 1000. Corpo sem `text` string → 422 `invalid_post` (código do pipe). Uma transação só.

- [x] **Step 1: Testes unitários** — `LiveCommunityFacts` com post publicado → `publishedPost: true`; com visita de sala → `joinedStudyRoom: true`; share de figurinha bloqueada → `sticker_locked` antes de validar o texto; share de `welcome` → `PostPublisher` recebe `tag: 'conquista'`, `stickerId: 'welcome'`.
- [x] **Step 2: Rodar `npm test -- src/album`** — Expected: FAIL. Implementar e trocar o provider (apagar o `NoCommunityFactsReader`; `AlbumModule` importa `CommunityModule` e `RoomsModule`) — Expected: PASS.
- [x] **Step 3: Integração** em `album.int.test.ts` — share de `welcome` com `'Comecei!'` → 201 com `postId`; o post aparece no feed de outro usuário com `{ tag: 'conquista', sticker: 'welcome' }`; o álbum passa a ter `first-post` desbloqueada; share de `fire-week` → 409 `sticker_locked`; share de `xyz` → 404 `sticker_not_found`; `text: ''` → 422 `invalid_post`; entrar numa sala ao vivo (`insertRoom` + `join`) → `in-group` desbloqueada, e continua desbloqueada depois de sair.
- [x] **Step 4: Rodar `npm run check`** — Expected: verde.
- [x] **Step 5: Commit** — `feat: unlock community stickers from real facts and share stickers as posts`

---

### Task 11: `GET /me/summary` completo do social e varreduras de privacidade e bloqueio (`shell`)

**Files:**

- Modify: `src/shell/use-cases/get-shell-summary.use-case.ts` (+ teste), `src/shell/shell.module.ts`
- Test: `src/shell/shell.int.test.ts`, `src/shell/privacy-sweep.int.test.ts`, `src/shell/block-sweep.int.test.ts`

**Interfaces:**

- Consumes: `RoomFacts.pickForSummary` (Task 9); `Notifier.unreadCount` (Task 4); `Trails.require` (carreira para a preferência da sala).
- Produces: `studyRoom` = `pickForSummary(tx, userId, career.id, now)`; `unreadNotifications` = `unreadCount`.

- [x] **Step 1: Teste unitário** — fakes com uma sala ao vivo e duas notificações não lidas → `studyRoom: { id, name, time: '19h00', participants: 3 }`, `unreadNotifications: 2`; sem salas → `studyRoom: null`.
- [x] **Step 2: Rodar `npm test -- src/shell`** — Expected: FAIL. Implementar (`ShellModule` importa `RoomsModule`, `NotificationsModule`) — Expected: PASS.
- [x] **Step 3: `shell.int.test.ts`** — usuário novo continua com `studyRoom: null` e `unreadNotifications: 0`; com sala ao vivo inserida → `studyRoom.id` dela; após uma resposta em post dele → `unreadNotifications: 1`, e depois de `POST /notifications/:id/read` → `0`.
- [x] **Step 4: `privacy-sweep.int.test.ts`** — Bia (`name: 'Bia Secreta'`, carreira `cloud`) desliga `showAvatar` e `showCareer`, é verificada como mentora, posta, responde no post da Ana, cria uma sala ao vivo, entra numa sala da Ana, pede lembrete numa sala agendada e ganha XP na semana. A Ana busca `GET /community/posts`, o detalhe de cada post, `GET /community/rooms`, o detalhe de cada sala, `GET /community/mentors`, `GET /community/people/<bia>`, `GET /ranking/weekly`, `GET /notifications` e `GET /me/summary`; todo `author` e participante com o `id` da Bia tem `careerId: null` (a sala da Bia é criada em `back-end`, então nenhum `cloud` aparece por ela) e o nome `Bia Secreta`; a Bia aparece em `/community/mentors` com `careerId: null`; `/community/people/<bia>` → `{ visibility: 'private', id, name: 'Bia Secreta' }`; nenhum corpo traz `avatarUrl` não nulo para ela. A própria Bia, nos mesmos endpoints, vê `careerId: 'cloud'` nos itens dela.
- [x] **Step 5: `block-sweep.int.test.ts`** — Ana bloqueia Bia; Bia posta, responde no post do Caio e no da Ana, cria sala ao vivo, entra na sala do Caio, pede lembrete na sala agendada do Caio e é mentora verificada. Para a Ana: feed sem posts da Bia, `replyCount` do post do Caio sem a resposta dela, post da Bia `hidden`, sala da Bia fora da lista e 404 no detalhe, Bia fora de `participants` e `interested` da sala do Caio, Bia fora de `/community/mentors`, `/community/people/<bia>` → 404, `/me/summary` nunca aponta a sala da Bia, nenhuma notificação com ator Bia. Para o Caio, tudo da Bia aparece.
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: fill study room and unread notifications in the shell summary`

---

### Task 12: Conta, exclusão e expurgo (`account`)

**Files:**

- Modify: `prisma/schema.prisma` (`User.passwordChangedAt`); migração `account` (criada com `--create-only`, acrescentando `update users set password_changed_at = created_at where password_hash is not null;`, depois aplicada)
- Modify em `src/auth/`: `interfaces/user.repository.ts`, `repositories/prisma-user.repository.ts` (`create` grava `passwordChangedAt` quando há senha; `close`; `isOpen`; `findPasswordChangedAt`; `deleteClosedBefore`), `interfaces/oauth-identity.repository.ts` + repositório (`deleteForUser`), `interfaces/refresh-token.repository.ts` + repositório (`revokeAllForUser`), `guards/auth.guard.ts` (+ teste)
- Create em `src/auth/`: `account-closer.ts` (+ teste), `account-status.ts` (+ teste); Modify: `index.ts`, `auth.module.ts` (exporta `AccountCloser`, `RequestPasswordResetUseCase`)
- Create em `src/community/`: `community-eraser.ts` (+ teste); `src/rooms/room-eraser.ts` (+ teste); Modify: repositórios de `community` e `rooms` com os métodos de apagar abaixo
- Create em `src/account/`: `account.module.ts`, `index.ts`, `interfaces/saved-results-reader.ts`, `services/no-saved-results.ts`, `dtos/account.dto.ts`, `use-cases/`: `get-account`, `unblock-person`, `clear-saved-results`, `send-password-reset`, `delete-account`, `purge-closed-accounts` (+ testes), `controllers/account.controller.ts`
- Modify: `test/fakes/user-repository.ts`, `test/fakes/refresh-token-repository.ts`, `test/fakes/oauth-identity-repository.ts` e os fakes de `community`/`rooms`
- Test: `src/account/account.int.test.ts`, `src/account/purge.int.test.ts`
- Modify: `src/app.module.ts` (`AccountModule`)

**Interfaces:**

- Produces (auth):

```ts
export interface UserRepository {
  close(tx: Tx, id: string, change: { email: string; closedAt: Date }): Promise<void>;
  isOpen(tx: Tx, id: string): Promise<boolean>;
  findPasswordChangedAt(tx: Tx, id: string): Promise<Date | null>;
  deleteClosedBefore(tx: Tx, cutoff: Date): Promise<number>;
}
export interface OAuthIdentityRepository {
  deleteForUser(tx: Tx, userId: string): Promise<void>;
}
export interface RefreshTokenRepository {
  revokeAllForUser(tx: Tx, userId: string, at: Date): Promise<void>;
}
export class AccountCloser {
  close(tx: Tx, userId: string, at: Date): Promise<void>;
}
export class AccountStatus {
  isOpen(userId: string): Promise<boolean>;
}
```

- `close` grava `closedAt`, troca o e-mail por `closed-<id>@closed.nortly.invalid` e zera `phone`; `AccountCloser.close` chama `close`, `deleteForUser` e `revokeAllForUser`. `AccountStatus` (helper da raiz) abre transação e chama `isOpen`. `AuthGuard` recebe `AccountStatus`: claims válidos de conta fechada não setam principal; rota protegida → 401 `unauthenticated`, rota pública segue como anônima.
- Produces (`community`): `CommunityEraser.eraseMember(tx, userId, at)` → posts dele com `removedAt = at` e `text = ''`; apaga respostas, curtidas (`post_likes`, `reply_likes`), denúncias feitas por ele e bloqueios feitos por ele ou contra ele. Produces (`rooms`): `RoomEraser.eraseMember(tx, userId, at)` → apaga presença e lembretes dele; salas criadas por ele ainda não encerradas ficam canceladas (e `clearRoom`).
- Produces (`account`): `SavedResultsReader { counts(tx, userId): Promise<{ resume: number; interview: number }>; clear(tx, userId, kind: 'resume' | 'interview'): Promise<void> }`, `SAVED_RESULTS_READER`, `NoSavedResults`; `PurgeClosedAccountsUseCase.execute(): Promise<number>` (apaga `closedAt <= now − 30 dias`; exportado no `index.ts` para o job do Plano 4).

Endpoints (respostas: `W/src/features/profile/schemas/account.schema.ts`):

| Rota                                  | Corpo              | Sucesso                                                  | Erros                       |
| ------------------------------------- | ------------------ | -------------------------------------------------------- | --------------------------- |
| `GET /account`                        | —                  | 200 `accountInfoSchema`                                  | 401                         |
| `DELETE /account/blocks/:personId`    | —                  | 200 `accountInfoSchema`                                  | 404 `not_found`             |
| `DELETE /account/saved-results/:kind` | —                  | 200 `accountInfoSchema`                                  | 404 `not_found`             |
| `POST /account/password-reset`        | —                  | 200 `{ ok: true }`                                       | 409 `no_password`           |
| `DELETE /account`                     | `{ confirmation }` | 200 `{ ok: true, purgeWithinDays: 30 }` + cookies limpos | 422 `confirmation_required` |

- `GET /account`: `name`, `email`, `phone`, `provider`, `passwordChangedAt` ISO ou `null`, `blocked` = `Moderation.blockedBy` com nomes de `PublicProfiles`, `savedResults` da porta.
- Senha: usuário sem `passwordHash` → 409 `no_password`; senão `RequestPasswordResetUseCase.execute({ email })` (o e-mail sai pelo `Mailer`).
- `DeleteAccountUseCase.execute(userId, confirmation)`: `confirmation.trim() !== 'EXCLUIR'` → 422 `confirmation_required`; numa transação: `AccountCloser.close`, `CommunityEraser.eraseMember`, `RoomEraser.eraseMember`, `Notifier.forgetActor`. O controller chama `clearSessionCookies`.

- [x] **Step 1: Testes unitários** — `AccountCloser` com fakes: e-mail vira `closed-<id>@closed.nortly.invalid`, telefone `null`, identidades apagadas, refresh tokens revogados; `AuthGuard` com claims válidos e `AccountStatus` falso → `UnauthorizedError`; `DeleteAccountUseCase` com `'excluir'` → `confirmation_required` e nada é chamado; `PurgeClosedAccountsUseCase` com `FakeClock` apaga quem fechou há 30 dias e mantém quem fechou há 29; `SendPasswordResetUseCase` de conta Google → `no_password`.
- [x] **Step 2: Rodar `npm test -- src/auth src/account src/community src/rooms`** — Expected: FAIL. Implementar migração (`--create-only` + `update` + `db:migrate` + `db:generate`), repositórios, helpers, guard e use-cases — Expected: PASS.
- [x] **Step 3: `account.int.test.ts`**

```ts
it('closes the account at once and frees email and phone', async () => {
  const registered = await testApp
    .request()
    .post('/onboarding/register')
    .send({ ...answers, method: 'email', email: 'bia@nortly.dev', password: 'segredo123' })
    .expect(200);
  const old = parseSetCookie(registered);
  const oldCookies = `nortly_access=${old['nortly_access']?.value}; nortly_refresh=${old['nortly_refresh']?.value}`;
  const bia = await signIn(testApp, 'bia@nortly.dev', 'segredo123');
  await bia.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);
  await testApp.request().get('/auth/me').set('Cookie', oldCookies).expect(401);
  await testApp.request().post('/auth/refresh').set('Cookie', oldCookies).expect(401);
  await testApp
    .request()
    .post('/auth/login')
    .send({ email: 'bia@nortly.dev', password: 'segredo123' })
    .expect(401);
  await testApp
    .request()
    .post('/onboarding/register')
    .send({ ...answers, method: 'email', email: 'bia@nortly.dev', password: 'outra123' })
    .expect(200);
});
```

(`answers` como no `onboarding.int.test.ts`, e o novo cadastro reusa o mesmo telefone; `parseSetCookie` de `test/cookies.ts`; o cookie de refresh tem path `/auth` no teste, então `POST /auth/refresh` o recebe.) E ainda: depois da exclusão, para outro usuário: post da Bia no detalhe → `{ visibility: 'removed' }` com as respostas dos outros, fora do feed; resposta da Bia some do post de outro; Bia fora do ranking; sala criada pela Bia cancelada; presença dela some de `participants`; notificação em que ela é ator some do centro do outro. `GET /account` com `blocked: [{ id, name }]` depois de bloquear alguém, `DELETE /account/blocks/<id>` → lista vazia, de novo → 404 `not_found`; `DELETE /account/saved-results/resume` → 200 com `{ resume: 0, interview: 0 }`, `/saved-results/photos` → 404 `not_found`; `POST /account/password-reset` de conta e-mail → 200, de conta Google (`POST /auth/oauth/google` com e-mail novo) → 409 `no_password`; `{ confirmation: 'excluir' }` → 422 `confirmation_required`; `passwordChangedAt` não nulo para conta com senha.

- [x] **Step 4: `purge.int.test.ts`** — usuária com onboarding, tarefa concluída, timer, post, resposta, curtidas, denúncia, bloqueio, sala criada, presença, lembrete, notificação recebida e como ator, perfil, preferências, mentoria verificada e trilha de mentor; exclusão; `closed_at` recuado 31 dias por `update`; `PurgeClosedAccountsUseCase` do container → devolve 1. Varredura:

```ts
const columns = await tx.$queryRaw<{ table_name: string; column_name: string }[]>`
  select kcu.table_name, kcu.column_name
  from information_schema.referential_constraints rc
  join information_schema.key_column_usage kcu on kcu.constraint_name = rc.constraint_name
  join information_schema.constraint_column_usage ccu on ccu.constraint_name = rc.unique_constraint_name
  where ccu.table_name = 'users'`;
for (const { table_name, column_name } of columns) {
  const [row] = await tx.$queryRawUnsafe<{ count: bigint }[]>(
    `select count(*) as count from "${table_name}" where "${column_name}" = $1`,
    userId,
  );
  expect({ table: table_name, column: column_name, count: Number(row?.count) }).toEqual({
    table: table_name,
    column: column_name,
    count: 0,
  });
}
```

E ainda: conta fechada há 29 dias não é expurgada; `users` sem a linha.

- [x] **Step 5: Dtos, controller e `AccountModule` (importa `AuthModule`, `ProfileModule`, `CommunityModule`, `RoomsModule`, `NotificationsModule`; provê `SAVED_RESULTS_READER` com `NoSavedResults`; exporta `PurgeClosedAccountsUseCase`); `CommunityEraser` e `RoomEraser` exportados nos `index.ts`; registrar no `AppModule`.**
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: add account page, immediate account closure and 30-day purge`

---

### Task 13: Seed social, documentação e ADR

**Files:**

- Create: `src/database/seed-social-kit.ts` (monta os use-cases sociais com `new`), `src/database/seed-mentorship.ts`, `src/database/seed-community.ts`, `src/database/seed-rooms.ts`
- Modify: `src/database/seed-all.ts`, `src/database/seed-progress.ts` (se o `SeedKit` precisar expor algo), `src/database/seed.ts` (mensagem final)
- Create: `docs/adr/0003-social-privacy-and-account-closure.md`
- Modify: `CLAUDE.md`, `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md`, `docs/backlog.md`
- Test: `src/database/seed-all.int.test.ts`

**Interfaces:**

- Consumes: `ApplyMentorshipUseCase`, `SubmitMentorTrailUseCase`, `MentorshipDecisions`, `MentorshipRepository.setBio` (Task 3); `UpdateAboutUseCase` (Task 1); `PublishPostUseCase`, `ReplyToPostUseCase`, `LikePostUseCase`, `BlockPersonUseCase` (Tasks 5 e 6); `CreateRoomUseCase`, `JoinRoomUseCase`, `ToggleRoomReminderUseCase`, `RecordRoomMinutesUseCase`, `LeaveRoomUseCase` (Tasks 8 e 9); `SeedClock` e `SeedKit` (Plano 2).
- Produces: `seedSocial(kit: SeedKit, social: SocialSeedKit, tx: Tx, now: Date, people: SeedPeople): Promise<void>`, chamado no fim do `seedAll`. `SeedPeople` = `{ ana: string; mentors: SeedMentor[]; competitors: { id: string; name: string }[] }` (ids reais dos usuários já gravados; `seedCompetitors` passa a devolver a lista).

Tudo pelos use-cases reais com o `SeedClock` posicionado em cada momento (ADR 0002); nenhum momento depois de `now`.

- Mentores: cada um aplica 12 dias antes (`linkedin.com/in/<slug>`, cargo do mock: Carla `Engenheira de software pleno`, Rafael `Engenheiro de back-end`, Júlia `Cloud engineer`, Diego `Analista de dados sênior`) e o admin verifica 10 dias antes; bio de uma ou duas frases por mentor (texto livre, a da Carla verbatim do mock); Carla e Júlia conectam GitHub; Carla envia uma trilha aprovada 5 dias antes; Rafael envia uma trilha que fica em `review`.
- Ana: `UpdateAbout` com `{ situation: 'other-area', jobTitle: 'Analista administrativa' }`; posta uma dúvida (`Qual a diferença entre servidor e API? Eu sempre confundo.`) 3 h antes e Carla responde 2 h antes (gera a notificação real, não lida); Ana bloqueia o concorrente `Igor`.
- Comunidade: os posts de `W/src/mocks/community-state.ts` (exceto o removido e o da Ana acima), com autores trocados por mentores e concorrentes do seed e tags válidas (`back-end`, `duvida`, `conquista`), horários relativos a `now` como no mock, e as respostas; curtidas por concorrentes em rodízio; `Igor` publica um post (Ana não deve vê-lo); um concorrente compartilha a figurinha `welcome` (post `conquista`).
- Salas (horários em SP calculados com `timeKey`/`atDayTime`; `day` = `'today'` quando o dia SP do horário é o do relógio de criação, senão `'tomorrow'`):
  - `Sala Cloud` (`cloud`, foco 25) criada pela Júlia, começa 20 min antes de `now`; 4 concorrentes entram entre 18 e 2 min antes.
  - `Sala Dados` (`dados`, foco 50) criada pelo Diego, começa 40 min antes; 8 concorrentes entram (cheia).
  - `Sala Back-end` (`back-end`, foco 50) criada pelo Rafael para daqui a 3 h (hoje ou amanhã, conforme o dia SP); 2 concorrentes pedem lembrete.
  - `Revisão de SQL` (`dados`, foco 25) criada pela Carla para amanhã às 19:30.
  - A Ana entrou 2 dias antes numa sala da Carla daquele dia, ficou 20 min (`RecordRoomMinutes`) e saiu (figurinha `in-group`; o dia já contava, o streak não muda).
- Mensagem final do seed acrescenta as salas e o admin para as decisões.

- [x] **Step 1: Estender `seed-all.int.test.ts`**

```ts
it('seeds a living community around Ana', async () => {
  const agent = await signIn(testApp, 'ana@nortly.dev');
  const feed = postListSchema.parse((await agent.get('/community/posts').expect(200)).body);
  expect(new Set(feed.posts.map((p) => p.author.id)).size).toBeGreaterThanOrEqual(4);
  expect(feed.posts.some((p) => p.author.name === 'Igor')).toBe(false);
  const mentors = mentorListSchema.parse(
    (await agent.get('/community/mentors').expect(200)).body,
  ).mentors;
  expect(mentors).toHaveLength(4);
  expect(mentors.every((m) => m.bio.length > 0)).toBe(true);
  expect(mentors.find((m) => m.name === 'Carla Menezes')).toMatchObject({ trailsPublished: 1 });
  const rooms = roomListSchema.parse((await agent.get('/community/rooms').expect(200)).body).rooms;
  expect(new Set(rooms.map((r) => r.status))).toEqual(new Set(['live', 'full', 'scheduled']));
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(summary.studyRoom).not.toBeNull();
  expect(summary.unreadNotifications).toBe(1);
});
```

E ainda: o progresso da Ana continua o do Plano 2 (`streak { current: 6, record: 12 }`, etapa 3); álbum da Ana com `in-group` e `first-post`; `GET /admin/reviews` do admin com a trilha do Rafael; perfil da Ana com `jobTitle: 'Analista administrativa'`.

- [x] **Step 2: Rodar `npm run test:int -- src/database/seed-all`** — Expected: FAIL. Implementar os arquivos `seed-*.ts` (cada um ≤ 250 linhas) — Expected: PASS.
- [x] **Step 3: Rodar `npm run db:seed` duas vezes seguidas** — Expected: sucesso nas duas.
- [x] **Step 4: Documentação**
  - `docs/adr/0003-social-privacy-and-account-closure.md` (status aceito): identidade pública só por `PublicProfiles`; nome sempre visível, `showAvatar` desligada esconde foto e perfil; bloqueio de mão única numa tabela só e denúncia escondendo só para quem denunciou, ambos por `Moderation`; presença de sala com uma linha por usuário, lock `FOR UPDATE` na entrada e minutos calculados pelo servidor; fechamento imediato da conta (tombstone de e-mail, sessões revogadas, guard) e expurgo em cascata depois de 30 dias; módulo `account` separado do `profile` para evitar ciclo; desvios de contrato que o Plano 4 leva ao web.
  - `CLAUDE.md`: módulos novos e o grafo de dependências da Decisão 1; portas novas em "Portas com adapter fake" (`ConnectionProvider`, `PushSender`, `SavedResultsReader`) e o `CommunityFactsReader` agora real; `test/social.ts`, `test/mentorship.ts`, `test/rooms.ts`, `test/profile-setup.ts`, `test/community-setup.ts`, `test/rooms-setup.ts` em "Testes"; seed social no comando `db:seed`; armadilha: `AuthGuard` consulta o banco a cada requisição autenticada (conta fechada).
  - Roadmap: linha do Plano 3 com o caminho deste plano e "concluído"; Plano 4 recebe: agendar `PurgeClosedAccountsUseCase` e os jobs de notificação pelo `Notifier`, trocar `SavedResultsReader`, avatar, e no web tornar nuláveis `mentor.careerId`/`level`/`streakDays`, alargar `postTagSchema`, `careerIdSchema` e `trailCareerSchema` para as carreiras do conteúdo e trocar "privado por padrão" por "público por padrão" (`CLAUDE.md` do web e textos).
  - Backlog: perfil público de pessoa que não é mentora (o contrato só tem o formato de mentor); moderação de denúncias (hoje só registradas); notificações de mentoria (preferência `mentors` sem evento).
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: seed the community, rooms and mentors and document social privacy`
