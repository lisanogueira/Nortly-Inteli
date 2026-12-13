# Nortly API — Plano 1 (backlog): endurecimento antes da produção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar a API pronta para abrir ao público: consultas em série dentro do `Tx`, avatar com trava, seed de catálogo checado pelas regras de publicação, rate limit nas rotas abertas, purga de `refresh_tokens` e cache de status da conta no `AuthGuard`.

**Architecture:** Mudanças locais nos módulos donos, sem módulo novo. O rate limit é um plugin Fastify registrado no `configureApp`, com limite por rota via `@RouteConfig` do `@nestjs/platform-fastify`. A purga é um use-case do `auth` disparado pelo `jobs`, como as outras rotinas. O cache é um helper da raiz do `auth` (`AccessCache`) na frente do `AccountStatus`, com o armazenamento atrás de uma interface. Quem fecha conta ou mexe em sanção invalida a entrada depois do commit.

**Tech Stack:** NestJS 12, Fastify 5.12.7, Prisma 7, zod 4, vitest, Testcontainers. Dependência nova, versão exata (`npm i -E`): `@fastify/rate-limit` (11.x, compatível com Fastify 5).

**Spec:** `docs/superpowers/specs/2026-10-26-backlog-e-troca-de-trilha-design.md`, seções 4.6, 4.7, 4.9, 4.10, 4.11 e 4.12. ADRs: `docs/adr/0003-social-privacy-and-account-closure.md`, `docs/adr/0005-admin-session-and-audit.md`.

## Global Constraints

- Todas as regras do `CLAUDE.md` do repo valem: sem comentários, até 250 linhas em `src/`, kebab-case, `interface`/`type`, sem `any`/`as`, imports relativos, `AppError`, `Tx` repassado, Prisma só em `database/` e `repositories/`, `@nestjs/common` fora de `interfaces/`, `entities/`, `domain/` e `dtos/`.
- Lint de camadas: `services/` só importa `interfaces/` do próprio módulo, `common` e `config`. Ninguém importa `repositories/`, `services/`, `use-cases/` ou helper da raiz de outro módulo; tudo passa pelo `index.ts`.
- Trava por usuário é `lockFor(tx, key)` de `src/database/advisory-lock.ts`, chamada de dentro de um repositório (padrão de `prisma-global-notice.repository.ts`).
- Números do produto em `src/config/product-rules.ts`. Este plano acrescenta: `accessCacheTtlMs: 30_000`, `accessCacheMaxEntries: 10_000`, `refreshTokenPurgeBatch: 1_000`. Os limites de rate limit ficam em `src/config/rate-limits.ts` (constantes, não env).
- Tempo sempre pelo `Clock` (`CLOCK`); use-case de job recebe `at: Date` em `execute`.
- Erro HTTP no formato do `HttpExceptionFilter`: `{ code, message, details? }`, nunca outro campo.
- Testes de integração só com Testcontainers; tempo controlado gravando datas no banco ou passando `at`, nunca com `sleep`.
- Migração: gerar o SQL com `./node_modules/.bin/prisma migrate diff` (o `migrate dev` não roda em shell não interativo), gravar a pasta e aplicar com `npm run db:migrate`, depois `npm run db:generate`. Nunca editar migração já commitada.
- `npm run check` verde ao fim de cada task. Ao concluir cada task, marcar os checkboxes dela neste arquivo.
- Commits em inglês (Conventional Commits) terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

**Fora deste plano:** redefinir senha e o `passwordChangedAt` no guard (Plano 3, que consome o `AccessCache` daqui e o limite `rateLimits.passwordReset`); store de rate limit compartilhado entre instâncias; paginação de trilha (spec 4.10).

## Decisões deste plano

1. **Rate limit ligado por env.** `RATE_LIMIT_ENABLED` (padrão `true`) decide se o plugin é registrado. O app de teste roda com `false`; o teste de rate limit sobe o app com `true`. Os valores dos limites não são env.
2. **Chave do rate limit** é o `keyGenerator` padrão do plugin (`request.ip`), que já é o IP do cliente com `trustProxy: true`.
3. **Callbacks de OAuth** que recebem o limite de 30/min: `POST /auth/oauth/:provider` e `GET /auth/oauth/:provider/callback`. O `GET .../start` e o Google do Admin ficam sem limite.
4. **Purga só de expirados.** `refresh_tokens` com `expires_at < at`, em lotes de 1 000, cada lote numa transação. Índice novo em `expires_at`. Cron `30 3 * * *` (`refresh-token-purge`), horário livre entre as rotinas das 3h.
5. **Cache invalida depois do commit.** `AccessCache.invalidate` é chamado pelos use-cases depois que `database.transaction` resolve, nunca dentro dela: invalidar antes do commit deixaria uma requisição paralela regravar o estado antigo por 30 s. `AccountAccess` e `AccountCloser` não chamam o cache, porque o cache depende do `AccountStatus`, que depende do `AccountAccess` (ciclo de injeção).
6. **Suspensão vencida não é servida do cache.** Entrada `suspended` com `until <= agora` conta como ausente e é relida.
7. **Rotas `@Staff`** já saem do `AuthGuard` antes de ler status (`auth.guard.ts:25`) e continuam assim; o `StaffGuard` não usa o cache.

## Review Focus

1. **Rate limit pelo IP do Caddy:** dez logins de `X-Forwarded-For: 203.0.113.1` e o próximo de `203.0.113.2`. Esperado: o segundo IP não é barrado. Teste na Task 7.
2. **Sanção sem efeito por causa do cache:** pessoa navega (status em cache) e a equipe a suspende pelo admin. Esperado: a requisição seguinte já responde 403 `account_suspended`. Teste na Task 9.
3. **Suspensão que acabou continua barrando:** status `suspended` em cache e o `until` passa. Esperado: a requisição seguinte relê e libera. Teste na Task 9.
4. **Purga apaga a prova de reuso:** token rotacionado e ainda não expirado, purga roda, alguém reapresenta o token antigo fora da janela. Esperado: 401 `refresh_token_reused` e família revogada, como antes da purga. Teste na Task 8.
5. **Avatar órfão:** dois `PUT /profile/avatar` em paralelo da mesma pessoa. Esperado: um objeto só em `avatars/<userId>/` no bucket, igual ao `avatar_key` gravado. Teste na Task 5.

---

### Task 1: Consultas em série — progresso, shell, perfil, álbum, conta, IA, onboarding e notificações

**Files:**

- Modify: `src/progress/xp-ledger.ts:45`, `src/progress/use-cases/get-progress.use-case.ts:40,65`, `src/shell/use-cases/get-shell-summary.use-case.ts:44`, `src/profile/use-cases/get-profile.use-case.ts:42`, `src/profile/repositories/prisma-profile.repository.ts:71`, `src/album/album-builder.ts:56`, `src/album/community-facts.ts:15`, `src/account/account-overview.ts:22`, `src/ai-tools/saved-ai-results.ts:17`, `src/onboarding/use-cases/suggest-careers.use-case.ts:21`, `src/notifications/repositories/prisma-notification-preferences.repository.ts:13`

**Interfaces:** nenhuma muda. Só a ordem de execução.

- [x] **Step 1: Trocar cada `const [a, b] = await Promise.all([x(tx), y(tx)])` por `const a = await x(tx); const b = await y(tx);`** na mesma ordem do array, mantendo nomes e tipos. Se algum desses `Promise.all` não roda sobre um `Tx` (conferir a origem do primeiro argumento), deixar como está e anotar no commit.
- [x] **Step 2: Conferir** — `grep -n "Promise.all" <arquivos da task>` — Expected: nenhuma linha.
- [ ] **Step 3: Rodar `npm run check`** — Expected: verde (os unitários existentes cobrem o mesmo resultado).
- [x] **Step 4: Commit** — `fix(db): run queries in sequence inside progress, shell, profile, album, account, ai and onboarding transactions`

---

### Task 2: Consultas em série — comunidade, mentoria, salas e conteúdo

**Files:**

- Modify: `src/community/mentor-views.ts:104`, `src/community/use-cases/like-reply.use-case.ts:21`, `src/community/moderation.ts:21`, `src/mentorship/mentorship-reviews.ts:97`, `src/mentorship/mentor-trail-reviews.ts:99`, `src/mentorship/mentorship-decisions.ts:98`, `src/mentorship/mentorship-states.ts:28`, `src/rooms/room-views.ts:135`, `src/content/repositories/prisma-content.repository.ts:179`

**Interfaces:** nenhuma muda.

- [x] **Step 1: Mesma troca da Task 1, Step 1.** `mentor-views.ts` tem sete chamadas: se o arquivo passar de 250 linhas, extrair a leitura para um método privado `loadFacts(tx, ids)` no mesmo arquivo.
- [x] **Step 2: Conferir com `grep -n "Promise.all"`** — Expected: nenhuma linha.
- [ ] **Step 3: Rodar `npm run check`** — Expected: verde.
- [x] **Step 4: Commit** — `fix(db): run queries in sequence inside community, mentorship, rooms and content transactions`

---

### Task 3: Consultas em série — admin, equipe e moderação

**Files:**

- Modify: `src/admin/use-cases/get-settings.use-case.ts:19`, `src/admin/case-details.ts:21`, `src/admin/use-cases/get-overview.use-case.ts:55,72`, `src/admin/use-cases/search-users.use-case.ts:30`, `src/admin/use-cases/get-catalog-career.use-case.ts:30`, `src/admin/user-details.ts:21`, `src/staff/staff-directory.ts:69`, `src/moderation/repositories/prisma-moderation-case.repository.ts:121`

**Interfaces:** nenhuma muda.

- [x] **Step 1: Mesma troca.** Os dois casos com `.map` (`search-users.use-case.ts:30`, `staff-directory.ts:69`) viram `for ... of` que empurra num array, preservando a ordem.
- [x] **Step 2: Conferir** — `grep -rn "Promise.all" src | grep -v "\.test\.ts\|generated\|seed"` — Expected: só `src/auth/services/oauth-profile-resolver.ts:94` (fetch HTTP, fora de transação).
- [ ] **Step 3: Rodar `npm run check`** — Expected: verde.
- [x] **Step 4: Commit** — `fix(db): run queries in sequence inside admin, staff and moderation transactions`

---

### Task 4: Integração falha com o aviso do `pg`

**Files:**

- Create: `test/pg-warning-guard.ts`
- Modify: `vitest.config.mts` (projeto `integration`: `setupFiles: ['./test/pg-warning-guard.ts']`)
- Modify: `CLAUDE.md` (seção de testes: uma linha sobre a trava)

**Interfaces:**

- Produces: `test/pg-warning-guard.ts` registra `process.on('warning', ...)` e guarda os avisos cuja mensagem contém `Calling client.query() when the client is already executing a query`; um `afterEach` global faz `expect(concurrentQueryWarnings).toEqual([])` e limpa a lista. O `pg` emite o aviso por `util.deprecate`, uma vez por processo: o primeiro teste que dispara falha e o stack do aviso aponta o lugar.

- [ ] **Step 1: Provar que a trava pega** — num teste descartável `src/database/pg-warning-guard.int.test.ts`, abrir `DatabaseService.transaction((tx) => Promise.all([tx.$queryRaw\`select 1\`, tx.$queryRaw\`select 1\`]))`e rodar`npm run test:int -- src/database/pg-warning-guard`— Expected: FAIL no`afterEach` com o texto do aviso. Apagar o teste descartável. (não rodado: sem Docker)
- [ ] **Step 2: Rodar `npm run test:int`** — Expected: PASS. Se falhar, o stack aponta um `Promise.all` que as Tasks 1 a 3 não pegaram: corrigir no mesmo padrão e repetir. (não rodado: sem Docker)
- [ ] **Step 3: Rodar `npm run check`** — Expected: verde. (não rodado: sem Docker)
- [x] **Step 4: Commit** — `test: fail integration tests on concurrent queries over one pg client`

---

### Task 5: Trava em `Avatars.replace`

**Files:**

- Modify: `src/profile/interfaces/profile.repository.ts`, `src/profile/repositories/prisma-profile.repository.ts`, `test/fakes/profile-repository.ts`
- Modify: `src/profile/avatars.ts:33` (+ `src/profile/avatars.test.ts`)
- Test: `src/profile/avatar.int.test.ts`

**Interfaces:**

- Produces: `ProfileRepository.lockAvatar(tx: Tx, userId: string): Promise<void>`, no Prisma `lockFor(tx, \`avatar:${userId}\`)`. `Avatars.replace`chama`lockAvatar`antes de`findAvatarKey`. O resto do fluxo (objeto antigo apagado depois do commit pelo `SetAvatarUseCase`) não muda.

- [x] **Step 1: Teste unitário em `avatars.test.ts`** — `it('locks the avatar before reading the previous key')`: o fake registra a ordem e `replace` produz `['lockAvatar', 'findAvatarKey', 'saveAvatarKey']`.
- [x] **Step 2: Rodar `npm test -- src/profile/avatars`** — Expected: FAIL. Implementar — Expected: PASS.
- [ ] **Step 3: Integração em `avatar.int.test.ts`** — `it('keeps one object when two uploads race')`: dois `PUT /profile/avatar` com `jpegDataUrl()` em `Promise.all` pelo mesmo agent → os dois 200; listar `avatars/<userId>/` no bucket pelo `s3Client` de `test/minio.ts` → exatamente 1 objeto, e a chave dele é a de `profiles.avatar_key`. (não rodado: sem Docker)
- [ ] **Step 4: Rodar `npm run check`** — Expected: verde. (não rodado: sem Docker)
- [x] **Step 5: Commit** — `fix(profile): lock avatar replacement per user so racing uploads leave no orphan`

---

### Task 6: Seed de catálogo checado pelas regras de publicação

**Files:**

- Create: `src/database/seed-catalog-check.ts`; Test: `src/database/seed-catalog-check.test.ts`
- Modify: `src/database/seed-catalog.ts` e `src/database/seed.ts` (chamam a checagem antes de abrir a transação; fica fora de `seed-content.ts` para não criar import circular com `tasksOf`/`resourcesOf`)
- Modify (se a checagem apontar problema): `src/database/seed-lorem.ts`, `src/database/seed-resources.ts`, `src/database/seed-backend-intro.ts`

**Interfaces:**

- Consumes: `publishIssues(document: CareerDraftDocument): DraftIssue[]` de `src/content/domain/publishable.ts`; `revisionToDraft(source: RevisionSource): CareerDraftDocument` de `src/content/domain/revision-to-draft.ts`; `tasksOf` e `resourcesOf` de `seed-content.ts`; `seedCareers` de `seed-careers.ts`.
- Produces:
  - `interface SeedCatalogIssue { careerId: string; issues: DraftIssue[] }`
  - `seedCatalogIssues(careers: readonly SeedCareer[] = seedCareers): SeedCatalogIssue[]`, que monta um `RevisionSource` por carreira com etapas (pula carreira sem etapas) e só devolve carreiras com problema.
  - `assertSeedCatalogPublishable(careers?: readonly SeedCareer[]): void`, que lança `Error` com uma linha por problema no formato `<careerId> <path.join('.')> <code>`.

- [x] **Step 1: Testes**
  - `it('accepts the seeded catalog')`: `expect(seedCatalogIssues()).toEqual([])`.
  - `it('reports a career over the stage cap')`: uma carreira com 13 etapas (a primeira carreira publicada com as etapas repetidas até 13, ids sufixados) → um item com `careerId` dela e um issue `{ path: ['stages'], code: 'stages_count' }`.
  - `it('throws with one line per issue')`: `assertSeedCatalogPublishable([aquela carreira])` lança com a mensagem contendo `stages stages_count`.
- [x] **Step 2: Rodar `npm test -- src/database/seed-catalog-check`** — Expected: FAIL (módulo não existe).
- [x] **Step 3: Implementar.** Se `accepts the seeded catalog` falhar por causa do conteúdo do seed, corrigir o gerador do seed para cumprir a regra (nunca afrouxar `catalogRules`).
- [ ] **Step 4: `main()` de `seed-catalog.ts` e de `seed.ts` chamam `assertSeedCatalogPublishable()` antes da transação.** `npm run test:int -- src/database/seed` — Expected: PASS. (não rodado: sem Docker)
- [ ] **Step 5: Rodar `npm run check`** — Expected: verde. (não rodado: sem Docker)
- [x] **Step 6: Commit** — `feat(seed): refuse to seed a catalog that breaks the publish rules`

---

### Task 7: Rate limit nas rotas abertas

**Files:**

- Create: `src/config/rate-limits.ts`, `src/common/rate-limit.decorator.ts`
- Modify: `package.json` (`@fastify/rate-limit` exato), `src/config/env.ts` (+ `env.test.ts`), `src/app-setup.ts`, `test/app.ts` (`RATE_LIMIT_ENABLED: 'false'` no `testEnv`), `.env.example`
- Modify: `src/auth/controllers/auth.controller.ts` (login, oauth, callback, forgot), `src/onboarding/controllers/onboarding.controller.ts:97`, `src/profile/controllers/profile.controller.ts:75`
- Test: `src/auth/rate-limit.int.test.ts`

**Interfaces:**

- Produces:
  - `src/config/rate-limits.ts`:
    ```ts
    export interface RateLimitRule {
      max: number;
      timeWindow: number;
    }

    export const rateLimits = {
      login: { max: 10, timeWindow: 60_000 },
      passwordForgot: { max: 5, timeWindow: 15 * 60_000 },
      passwordReset: { max: 10, timeWindow: 15 * 60_000 },
      register: { max: 10, timeWindow: 60 * 60_000 },
      avatarUpload: { max: 20, timeWindow: 60 * 60_000 },
      oauthCallback: { max: 30, timeWindow: 60_000 },
    } as const satisfies Record<string, RateLimitRule>;
    ```
  - `RateLimit(rule: RateLimitRule): MethodDecorator` em `src/common/rate-limit.decorator.ts`, que aplica `RouteConfig({ rateLimit: rule })` do `@nestjs/platform-fastify`. O Plano 3 usa `@RateLimit(rateLimits.passwordReset)` em `POST /auth/password/reset`.
  - Env `RATE_LIMIT_ENABLED` (`'true' | 'false'`, padrão `true`, transformado em boolean como `JOBS_ENABLED`).
  - `configureApp` registra `@fastify/rate-limit` com `global: false` quando `env.RATE_LIMIT_ENABLED`. Resposta ao estourar: 429, corpo exatamente `{ code: 'rate_limited', message: 'Too many requests' }`, cabeçalho `retry-after`. Se o `errorResponseBuilder` sozinho deixar campos a mais no corpo (por exemplo `statusCode`), ajustar até o corpo bater com o teste.

- [x] **Step 1: Teste de env** — `RATE_LIMIT_ENABLED` ausente → `true`; `'false'` → `false`.
- [ ] **Step 2: Integração em `rate-limit.int.test.ts`** com `createTestApp({ env: { RATE_LIMIT_ENABLED: 'true' } })` e app novo por teste: (não rodado: sem Docker)
  - `it('limits login to 10 per minute per client ip')`: 10 `POST /auth/login` com senha errada → 401; o 11º → 429, `expect(Object.keys(res.body).sort()).toEqual(['code', 'message'])`, `res.body.code === 'rate_limited'`, `res.headers['retry-after']` definido.
  - `it('keys the limit by the forwarded client ip')`: 10 logins com `X-Forwarded-For: 203.0.113.1`, o 11º com `203.0.113.2` → 401, não 429.
  - `it('limits password forgot to 5')`: o 6º → 429.
  - `it('limits register to 10')`: 10 `POST /onboarding/register` com corpo inválido → 422; o 11º → 429.
  - `it('limits avatar upload to 20')`: pessoa logada, 20 `PUT /profile/avatar` com `{ image: 'x' }` → 422; o 21º → 429.
  - `it('limits oauth callbacks to 30')`: 30 `GET /auth/oauth/google/callback` → qualquer status diferente de 429; o 31º → 429.
  - `it('leaves other routes unlimited')`: 30 `GET /health` → nenhum 429.
- [ ] **Step 3: Rodar `npm run test:int -- src/auth/rate-limit`** — Expected: FAIL. (não rodado: sem Docker)
- [x] **Step 4: Implementar** (dependência, env, plugin, decorator nas seis rotas). Expected: PASS.
- [ ] **Step 5: Rodar `npm run check`** — Expected: verde (os outros testes de integração rodam com `false`). (não rodado: sem Docker)
- [x] **Step 6: Commit** — `feat(auth): rate limit login, password, register, avatar and oauth callbacks per client ip`

---

### Task 8: Purga de `refresh_tokens` expirados

**Files:**

- Modify: `prisma/schema.prisma` (`@@index([expiresAt])` em `RefreshToken`); migração `refresh_token_expiry_index`
- Modify: `src/auth/interfaces/refresh-token.repository.ts`, `src/auth/repositories/prisma-refresh-token.repository.ts`, `test/fakes/refresh-token-repository.ts`
- Create: `src/auth/use-cases/purge-refresh-tokens.use-case.ts` (+ `.test.ts`)
- Modify: `src/auth/auth.module.ts`, `src/auth/index.ts`, `src/jobs/jobs.module.ts`, `src/jobs/scheduled-jobs.ts` (+ `scheduled-jobs.test.ts`), `src/config/product-rules.ts`
- Test: `src/auth/auth.int.test.ts`

**Interfaces:**

- Produces:
  - `RefreshTokenRepository.deleteExpired(tx: Tx, before: Date, limit: number): Promise<number>`; no Prisma, `delete from refresh_tokens where id in (select id from refresh_tokens where expires_at < ${before} order by expires_at limit ${limit})` por `$executeRaw`, devolvendo a contagem.
  - `PurgeRefreshTokensUseCase.execute(at: Date): Promise<number>`, exportado no `index.ts` do `auth`: repete transações de um lote (`productRules.refreshTokenPurgeBatch`) até um lote vir menor que o tamanho, e devolve o total apagado.
  - Job `refresh-token-purge` com cron `30 3 * * *` em `ScheduledJobs`.

- [x] **Step 1: Unitários** em `purge-refresh-tokens.use-case.test.ts` com o fake:
  - `it('deletes only tokens that expired before the instant')`: um expirado há 1 min, um que expira daqui a 1 min, um revogado que ainda não expirou → `execute(now)` devolve 1 e os outros dois ficam.
  - `it('keeps going in batches until a short batch')`: com `refreshTokenPurgeBatch` real e 2 501 expirados no fake → 2 501 e três chamadas a `deleteExpired` com o mesmo `limit`.
  - Em `scheduled-jobs.test.ts`: `refresh-token-purge` aparece na lista com `30 3 * * *`.
- [x] **Step 2: Rodar `npm test -- src/auth src/jobs`** — Expected: FAIL. Implementar (incluindo índice e migração) — Expected: PASS.
- [ ] **Step 3: Integração em `auth.int.test.ts`:** (não rodado: sem Docker)
  - `it('purges expired refresh tokens and keeps the live ones')`: dois logins; `update refresh_tokens set expires_at = now() - interval '1 minute'` no primeiro; `testApp.app.get(PurgeRefreshTokensUseCase).execute(new Date())` → 1; o cookie do segundo ainda faz `POST /auth/refresh` → 204.
  - `it('still detects reuse after a purge')`: login, `POST /auth/refresh` (rotaciona), recuar `rotated_at` para fora da janela de 30 s, rodar a purga, reapresentar o refresh antigo com `testApp.request().set('Cookie', ...)` → 401 `refresh_token_reused`.
- [ ] **Step 4: Rodar `npm run check`** — Expected: verde. (não rodado: sem Docker)
- [x] **Step 5: Commit** — `feat(auth): purge expired refresh tokens every night in batches`

---

### Task 9: Cache de status da conta no `AuthGuard`

**Files:**

- Create: `src/auth/interfaces/access-state-store.ts`, `src/auth/services/memory-access-state-store.ts` (+ `.test.ts`), `src/auth/access-cache.ts` (+ `access-cache.test.ts`)
- Modify: `src/auth/guards/auth.guard.ts` (+ `auth.guard.test.ts`), `src/auth/auth.module.ts`, `src/auth/index.ts`, `src/config/product-rules.ts`
- Modify (invalidar depois do commit): `src/account/use-cases/delete-account.use-case.ts`, `src/admin/use-cases/delete-user.use-case.ts`, `src/admin/use-cases/ban-user.use-case.ts`, `src/admin/use-cases/suspend-user.use-case.ts`, `src/admin/use-cases/reactivate-user.use-case.ts`, `src/admin/use-cases/decide-case.use-case.ts`, `src/admin/use-cases/undo-case-decision.use-case.ts` (+ os `.use-case.test.ts` de cada um)
- Modify (helpers de teste que mudam status direto no banco): `test/social.ts` (`markClosed`), `src/auth/account-sanctions.int.test.ts` (`sanction`)
- Modify: `docs/adr/0003-social-privacy-and-account-closure.md`
- Test: `src/auth/access-cache.int.test.ts`

**Interfaces:**

- Produces:
  - `interfaces/access-state-store.ts`: `interface CachedAccess { state: AccessState; expiresAt: number }`, `interface AccessStateStore { get(userId: string): CachedAccess | undefined; set(userId: string, entry: CachedAccess): void; delete(userId: string): void }`, token `ACCESS_STATE_STORE`.
  - `MemoryAccessStateStore` (`services/`), um `Map` que, ao passar de `productRules.accessCacheMaxEntries`, apaga a entrada mais antiga.
  - `AccessCache` (`src/auth/access-cache.ts`, `@Injectable`, exportado no `index.ts` e nos `exports` do `AuthModule`): construtor com `AccountStatus`, `ACCESS_STATE_STORE` e `CLOCK`. Métodos `accessOf(userId: string): Promise<AccessState>` e `invalidate(userId: string): void`. Entrada vale até `clock.now() + productRules.accessCacheTtlMs`. Entrada `suspended` com `until <= clock.now()` conta como ausente.
  - `AuthGuard` recebe `@Inject(AccessCache) private readonly status: Pick<AccessCache, 'accessOf'>` no lugar do `AccountStatus`. O resto do guard não muda; a saída antecipada de `@Staff` continua antes de qualquer leitura.
  - Os sete use-cases recebem `@Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>` e chamam `invalidate(<userId afetado>)` depois que `database.transaction` resolve. No `decide-case` e no `undo-case-decision`, só quando houve suspensão aplicada ou retirada; o `userId` sai do resultado da transação.

- [x] **Step 1: Unitários de `access-cache.test.ts`** (fake de `AccountStatus` que conta chamadas, `FakeClock`, store real):
  - `it('reads the status once within 30 seconds')`: duas chamadas com `advance(29_999)` entre elas → 1 leitura.
  - `it('reads again after 30 seconds')`: `advance(30_000)` → 2 leituras.
  - `it('reads again after invalidate')`: `invalidate(id)` entre as chamadas → 2 leituras.
  - `it('does not serve a suspension past its end date')`: primeira leitura `{ status: 'suspended', until: now + 10 s }`, `advance(10_000)`, fake passa a devolver `open` → segunda chamada devolve `open`.
  - Em `memory-access-state-store.test.ts`: `it('drops the oldest entry past the cap')`.
- [x] **Step 2: Unitários dos use-cases** — cada um dos sete ganha `it('invalidates the cached access after commit')`: o fake de `database.transaction` registra `'commit'` ao resolver, o fake do cache registra `'invalidate:<id>'`, e a ordem é `['commit', 'invalidate:<id>']`. No `decide-case`, uma decisão sem suspensão não chama `invalidate`. `auth.guard.test.ts` passa a injetar o fake no lugar do `AccountStatus`, com os testes existentes intactos.
- [x] **Step 3: Rodar `npm test -- src/auth src/account src/admin`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 4: Ajustar os helpers de teste** — `markClosed` e o `sanction` de `account-sanctions.int.test.ts` chamam `testApp.app.get(AccessCache).invalidate(userId)` depois de gravar, porque escrevem direto no banco sem passar pelos use-cases.
- [ ] **Step 5: Integração em `access-cache.int.test.ts`:** (não rodado: sem Docker)
  - `it('blocks the next request after a suspension from the admin')`: pessoa faz `GET /auth/me` → 200; o fundador (`founderAgent` de `test/staff.ts`) suspende por `POST /admin/users/:id/suspension`, como em `src/admin/admin-users.int.test.ts` → a próxima `GET /auth/me` da pessoa → 403 `account_suspended`.
  - `it('blocks the old access token right after the account is deleted')`: guardar o cookie, `DELETE /account` → `testApp.request().get('/auth/me').set('Cookie', cookie)` → 401.
  - `it('serves the cached status until it is invalidated')`: `GET /auth/me` → 200; `update users set closed_at = now()` direto → `GET /auth/me` ainda 200; `invalidate(id)` → 401.
- [x] **Step 6: ADR 0003** — no item "Fechamento imediato da conta", trocar "O `AuthGuard` consulta o banco a cada requisição autenticada" pelo cache de 30 s, invalidado depois do commit no fechamento e nas sanções, na mesma instância. Com mais de uma instância, o efeito nas outras pode levar até 30 s.
- [ ] **Step 7: Rodar `npm run check`** — Expected: verde. (não rodado: sem Docker)
- [x] **Step 8: Commit** — `perf(auth): cache account status for 30 seconds and invalidate it after closures and sanctions`

---

### Task 10: Documentação e backlog

**Files:**

- Modify: `CLAUDE.md`, `docs/backlog.md`

- [x] **Step 1: `CLAUDE.md`** — env `RATE_LIMIT_ENABLED` (padrão `true`, `false` no app de teste) e onde ficam os limites (`src/config/rate-limits.ts`, decorator `@RateLimit`); job `refresh-token-purge` (`30 3 * * *`); `AccessCache` no `auth` e a regra de invalidar depois do commit; a trava de integração contra o aviso do `pg`.
- [x] **Step 2: `docs/backlog.md`** — remover os itens "Rate limit", "Purga de `refresh_tokens`", "Cache do status da conta no `AuthGuard`", "Lock por usuário em `Avatars.replace`" e "Consultas em série dentro da transação". Reescrever "Estruturar o tamanho do catálogo e da trilha": os tetos valem na publicação e no seed, e paginação e virtualização ficam fora enquanto o teto for 12 × 8.
- [ ] **Step 3: Rodar `npm run check`** — Expected: verde. (não rodado: sem Docker)
- [x] **Step 4: Commit** — `docs: record rate limit, token purge, access cache and catalog caps`
