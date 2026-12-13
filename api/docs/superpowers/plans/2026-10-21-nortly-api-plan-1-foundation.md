# Nortly API — Plano 1: Fundação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar o repositório `nortly-api` com a arquitetura do catalogo-os sobre Prisma, harness de testes com Postgres real e a sessão completa (e-mail, OAuth simulado, refresh, logout, esqueci a senha), pronto para receber os domínios dos Planos 2–4.

**Architecture:** Monolito modular NestJS + Fastify, CommonJS, um módulo por domínio com controllers → use-cases → interfaces ← repositories, fronteiras cobradas por `eslint-plugin-boundaries` e `scripts/check-structure.ts`. Prisma 7 com driver adapter `pg`, client gerado em `src/database/generated` e importável só em `src/database/` e `repositories/`. Sessão por JWT em cookie httpOnly + refresh opaco com rotação.

**Tech Stack:** Node 22, TypeScript ~6.0.3, NestJS 12.2.0, Fastify 5, Prisma 7.10.1, zod 4.6.5, argon2, jose, nestjs-cls, nestjs-pino, vitest 5 + unplugin-swc, Testcontainers, supertest.

**Spec:** `docs/superpowers/specs/2026-10-21-nortly-api-design.md` (roadmap: `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md`).

**Referência:** `R/` = `/Users/devgabriel/Desktop/ramada/catalogo-os`. "Portar `R/x`" = copiar o arquivo e aplicar só as adaptações listadas (sem workspace/tenant, sem `@catalogo-os/contracts`, nomes `cos_` → `nortly_`). Ler `R/api/CLAUDE.md` antes da Task 1.

## Global Constraints

- Pasta do repo: `/Users/devgabriel/Desktop/side-projects/nortly-api`, git próprio, branch `main`.
- Versões exatas iguais a `R/api/package.json` para tudo que é comum; Prisma, `@prisma/client` e `@prisma/adapter-pg` em `7.10.1` (o dist-tag `latest` do CLI aponta para um RC 8; não usar).
- Sem `drizzle-orm`, `drizzle-kit`, `@aws-sdk/*`, OpenTelemetry, `csv-parse`, `image-size` neste plano.
- Sem comentários no código (regra `local/no-comments`); arquivos de `src/` com até 250 linhas; arquivos e pastas em kebab-case; `interface` para objeto, `type` para união/função; sem `any`, `@ts-ignore` ou `as` para calar o compilador; imports relativos.
- API na porta `3333`, rotas sem prefixo (`/auth/me`). O Vite do web faz proxy de `/api` → `http://127.0.0.1:3333` removendo `/api`.
- Corpo de erro sempre `{ code, message, details? }`. Mensagens em inglês; o web decide pelo `code`.
- Commits em inglês, Conventional Commits, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- `npm run check` (prisma generate, typecheck, lint, format, estrutura, unit com cobertura, integração, build) verde ao fim de cada task a partir da Task 1.
- Docker precisa estar rodando para `test:int`.

## Review Focus

1. **Cookie de refresh atrás do proxy do Vite:** o navegador chama `/api/auth/refresh`; com `Path=/auth` o cookie nunca seria enviado. O path vem de `AUTH_REFRESH_COOKIE_PATH` (padrão `/auth`; `.env.example` local usa `/api/auth`). Teste na Task 4.
2. **E-mail com maiúsculas e espaços** (`'  ANA@Nortly.dev '`) em login, OAuth com dica e esqueci a senha deve achar a mesma conta. Testes nas Tasks 4, 5 e 6.
3. **Esqueci a senha não revela contas:** e-mail inexistente ou conta só OAuth responde o mesmo `200 { ok: true }` e não envia e-mail. Teste na Task 6.
4. **Dica de e-mail do OAuth falso em produção** é ignorada: sem isso, qualquer pessoa entraria na conta de outra só informando o e-mail. Teste na Task 5.
5. **Corpo ausente, JSON inválido ou rota inexistente** responde 4xx no formato `{ code, message }`, nunca 500. Testes nas Tasks 3 e 4.

---

### Task 1: Esqueleto do repositório, lint e estrutura

**Files:**

- Create: `package.json`, `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `vitest.config.mts`, `eslint.config.ts`, `.prettierrc`, `.prettierignore`, `.gitignore`, `lefthook.yml`
- Create: `eslint-rules/no-comments.ts`, `eslint-rules/no-comments.test.ts`
- Create: `scripts/structure-rules.ts`, `scripts/check-structure.ts`, `scripts/structure-rules.test.ts`, `scripts/eslint-config.test.ts`
- Create: `src/main.ts` (provisório: `NestFactory` com módulo vazio), `src/app.module.ts`

**Interfaces:**

- Produces: scripts npm usados por todas as tasks: `dev`, `build`, `start`, `typecheck`, `lint`, `lint:fix`, `format`, `format:check`, `check:structure`, `test`, `test:int`, `test:coverage`, `db:generate`, `db:migrate`, `db:migrate:dev`, `db:seed`, `check`.

- [x] **Step 1: `git init` em `/Users/devgabriel/Desktop/side-projects/nortly-api` (a pasta já existe e só tem `docs/`), branch `main`.**

- [x] **Step 2: Portar a configuração**
  - `package.json`: de `R/api/package.json`. Nome `nortly-api`. Tirar dependências listadas como proibidas nas Global Constraints e `@catalogo-os/*`. Adicionar `prisma`, `@prisma/client`, `@prisma/adapter-pg` (`7.10.1`), `lefthook` (`2.1.15`, dev). Scripts:
    - `dev`: `nest start --watch --exec "node --env-file-if-exists=.env"`
    - `build`: `nest build`; `start`: `node dist/main.js`
    - `db:generate`: `prisma generate` (o `postinstall` com `prisma generate` entra na Task 3, quando existir schema)
    - `db:migrate`: `prisma migrate deploy`; `db:migrate:dev`: `prisma migrate dev`
    - `db:seed`: `tsx --env-file-if-exists=.env src/database/seed.ts`
    - `check`: `npm run db:generate && npm run typecheck && npm run lint && npm run format:check && npm run check:structure && npm run test:coverage && npm run test:int && npm run build`
    - Demais iguais a `R/api`.
  - `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`: portar; tirar `paths`.
  - `vitest.config.mts`: portar; tirar o alias; `coverage.exclude` acrescenta `src/database/generated/**`, `src/database/seed.ts`, `src/database/seed-*.ts`, `src/main.ts`; remove os itens de telemetria e drizzle.
  - `.prettierrc`: igual a `R/api/.prettierrc`. `.prettierignore`: `dist`, `coverage`, `node_modules`, `.vitest`, `src/database/generated`, `prisma/migrations`.
  - `.gitignore`: `node_modules`, `dist`, `coverage`, `.vitest`, `.env`, `src/database/generated`.
  - `lefthook.yml`: pre-commit com prettier, eslint e `tsc -p tsconfig.json --noEmit` na raiz (adaptar os comandos `api-*` de `R/lefthook.yml`, sem `root:`).
  - `eslint-rules/no-comments.ts` e teste: portar de `R/packages/eslint-rules/`.

- [x] **Step 3: Portar `eslint.config.ts` de `R/api/eslint.config.ts` com estas adaptações**
  - Import da regra: `./eslint-rules/no-comments`.
  - `globalIgnores`: acrescentar `src/database/generated`, `prisma/migrations`.
  - `databaseOnly` passa a ser: `pg`, `@prisma/adapter-pg`, `@prisma/client` (mensagem: `Driver e client do Prisma só em src/database/.`).
  - Nova restrição para `src/**/*.ts`: `no-restricted-imports` com `patterns: [{ group: ['**/database/generated/**'], message: 'Client gerado do Prisma só em src/database/ e repositories/.' }]` junto com `databaseOnly`.
  - Overrides: `src/database/**/*.ts` desliga `no-restricted-imports` (já existe); `src/*/repositories/**/*.ts` aplica só `databaseOnly` (sem o pattern do generated).
  - Categoria `seed`: `src/database/seed.ts` e `src/database/seed-*.ts`.

- [x] **Step 4: Portar `scripts/structure-rules.ts`, `check-structure.ts` e testes**
      Sufixo de repositório: só `.repository.ts` (sem `-provisioner.ts`). `sharedFolders`: `common`, `config`, `database`.

- [x] **Step 5: Portar `scripts/eslint-config.test.ts` e acrescentar dois casos**

```ts
it('blocks the generated Prisma client outside database and repositories', async () => {
  const messages = await lintFixture(
    'src/zz-a/use-cases/x.use-case.ts',
    "import type { Prisma } from '../../database/generated/prisma/client';",
  );
  expect(messages.map((m) => m.ruleId)).toContain('no-restricted-imports');
});

it('allows the generated Prisma client in repositories', async () => {
  const messages = await lintFixture(
    'src/zz-a/repositories/prisma-x.repository.ts',
    "import type { Prisma } from '../../database/generated/prisma/client';",
  );
  expect(messages.map((m) => m.ruleId)).not.toContain('no-restricted-imports');
});
```

(`lintFixture` = o helper que o arquivo portado já usa para criar fixtures em `src/zz-*`.)

- [x] **Step 6: `npm install` e rodar `npm run typecheck && npm run lint && npm run format:check && npm run check:structure && npm test`**
      Expected: tudo verde. (`db:generate`, `test:int` e `build` entram no `check` a partir da Task 3, quando existir schema; até lá rode os comandos isolados.)

- [x] **Step 7: Commit** — `chore: scaffold nortly-api with lint, structure and test tooling`

---

### Task 2: Núcleo compartilhado e bootstrap

**Files:**

- Create (portar de `R/api/src/common/`): `app-error.ts`, `http-exception.filter.ts`, `zod-validation.pipe.ts`, `ids.ts`, `clock.ts`, `email.ts`, `public.decorator.ts`, `roles.decorator.ts`, `principal.ts`, `principal-context.ts` + os `*.test.ts` correspondentes
- Create: `src/config/env.ts`, `src/config/env.module.ts`, `src/config/env.test.ts`
- Create (portar): `src/logger-options.ts` (+ teste), `src/app-setup.ts`, `src/main.ts`, `src/app.module.ts`
- Create: `src/health/` (liveness agora; readiness na Task 3)

**Interfaces:**

- Produces:
  - `type Role = 'user' | 'admin'`; `interface Principal { userId: string; role: Role }` em `src/common/principal.ts`
  - `setPrincipal(cls, principal)`, `findPrincipal(cls): Principal | null`, `getPrincipal(cls): Principal` (lança `UnauthorizedError('unauthenticated', 'Authentication required')`)
  - `@Public()`, `@Roles(...roles: Role[])`
  - `AppError`, `NotFoundError(message, code = 'not_found')`, `UnauthorizedError(code, message)`, `ForbiddenError(code, message)`, `ConflictError(code, message)`, `UnprocessableError(code, message, details?)`, `ValidationError(details, code = 'invalid_body', message = 'Invalid request body')`
  - `newId()`, `isId()`, `newToken()`, `hashToken()`; `Clock`, `CLOCK`, `systemClock`; `normalizeEmail(value: string): string` (trim + lowercase)
  - `ENV`, `type Env`, `parseEnv(source)`; `configureApp(app, env)`, `createFastifyAdapter()`

- [x] **Step 1: Escrever `src/config/env.test.ts`**

```ts
const base = {
  DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/nortly',
  JWT_SECRET: 'x'.repeat(32),
};

it('applies nortly defaults', () => {
  const env = parseEnv(base);
  expect(env.PORT).toBe(3333);
  expect(env.APP_URL).toBe('http://127.0.0.1:5180');
  expect(env.AUTH_REFRESH_COOKIE_PATH).toBe('/auth');
  expect(env.ACCESS_TOKEN_TTL_SECONDS).toBe(900);
  expect(env.REFRESH_TOKEN_TTL_DAYS).toBe(30);
  expect(env.PASSWORD_RESET_TTL_MINUTES).toBe(60);
  expect(env.AUTH_COOKIE_SECURE).toBe(true);
});

it('rejects insecure cookies in production', () => {
  expect(() => parseEnv({ ...base, NODE_ENV: 'production', AUTH_COOKIE_SECURE: 'false' })).toThrow(
    /AUTH_COOKIE_SECURE/,
  );
});

it('splits CORS_ORIGIN by comma', () => {
  expect(parseEnv({ ...base, CORS_ORIGIN: 'http://a.dev, http://b.dev' }).CORS_ORIGIN).toEqual([
    'http://a.dev',
    'http://b.dev',
  ]);
});
```

- [x] **Step 2: Rodar `npx vitest run src/config/env.test.ts`** — Expected: FAIL (módulo não existe).

- [x] **Step 3: Implementar `src/config/env.ts`**
      Portar `R/api/src/config/env.ts`. Variáveis: `NODE_ENV`, `PORT` (3333), `DATABASE_URL`, `JWT_SECRET` (min 32), `ACCESS_TOKEN_TTL_SECONDS` (900), `REFRESH_TOKEN_TTL_DAYS` (30), `AUTH_COOKIE_DOMAIN?`, `AUTH_COOKIE_SECURE` (padrão `true`), `AUTH_REFRESH_COOKIE_PATH` (padrão `/auth`, precisa começar com `/`), `CORS_ORIGIN`, `APP_URL` (padrão `http://127.0.0.1:5180`), `LOG_LEVEL`, `PASSWORD_RESET_TTL_MINUTES` (60). Sem S3/OTel/SHARE_BASE_URL.

- [x] **Step 4: Portar `src/common/*` e testes**
      Adaptações: `principal.ts` usa `Role`; `principal-context.ts` valida `{ userId: z.string(), role: z.enum(['user', 'admin']) }`; `http-exception.filter.ts` define `interface ApiErrorBody { code: string; message: string; details?: unknown }` localmente; `roles.decorator.ts` aceita `Role[]`; tirar `require-workspace.ts` e `id-param.pipe.ts`.

- [x] **Step 5: Portar `logger-options.ts` (+ teste), `app-setup.ts`, `main.ts`, `app.module.ts`**
      Tirar telemetria, `workspace_id` e a máscara de convite. `logger-options` redige `cookie`, `authorization`, `set-cookie` e mascara `token` em query string de qualquer URL. `app.module.ts` importa `EnvModule`, `ClsModule.forRoot({ global: true, middleware: { mount: true } })`, `LoggerModule`, `HealthModule` (guards globais entram na Task 4).

- [x] **Step 6: `src/health` com `GET /health` → `{ status: 'ok' }` (`@Public()`)**
      Portar `R/api/src/health/controllers/health.controller.ts` só com `health()`; `health.module.ts`, `index.ts`.

- [x] **Step 7: Rodar `npm run typecheck && npm run lint && npm test`** — Expected: PASS.

- [x] **Step 8: Commit** — `feat: add shared core, env validation and bootstrap`

---

### Task 3: Prisma, banco local e harness de integração

**Files:**

- Create: `prisma/schema.prisma`, `prisma.config.ts`, `prisma/migrations/<timestamp>_init/migration.sql` (gerado)
- Create: `src/database/database.service.ts`, `src/database/database.module.ts`, `src/database/tx.ts`, `src/database/database.service.int.test.ts`
- Create: `docker-compose.yml`
- Create: `test/global-setup.ts`, `test/postgres.ts`, `test/app.ts`
- Modify: `src/health/` (readiness), `src/app.module.ts`, `vitest.config.mts` (globalSetup), `package.json` (`postinstall: prisma generate`)
- Test: `src/health/health.int.test.ts`

**Interfaces:**

- Produces:
  - `type Tx = Prisma.TransactionClient` em `src/database/tx.ts`
  - `class DatabaseService { transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T>; ping(): Promise<void>; end(): Promise<void> }` (`@Global` via `DatabaseModule`)
  - `createTestApp(options?: { env?: Partial<Record<string, string>> }): Promise<TestApp>` com `TestApp { app; databaseUrl; request(): supertest.Agent; close(): Promise<void> }`
  - `createTestDatabase(): Promise<{ url: string; drop(): Promise<void> }>`
  - Tabelas `users`, `oauth_identities`, `refresh_tokens`, `password_reset_tokens` (modelos abaixo)

- [x] **Step 1: `docker-compose.yml`**
      Só Postgres neste plano (MinIO entra no Plano 4): serviço `postgres` `postgres:17-alpine`, `POSTGRES_PASSWORD: postgres`, `POSTGRES_DB: nortly`, porta `5432:5432`, volume nomeado, healthcheck `pg_isready -U postgres -d nortly` (portar de `R/infra/local/docker-compose.yml`).
      `.env.example`: `DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/nortly`, `JWT_SECRET=` (instrução de gerar com `openssl rand -hex 32` vai no CLAUDE.md, não no arquivo), `AUTH_COOKIE_SECURE=false`, `AUTH_REFRESH_COOKIE_PATH=/api/auth`, `APP_URL=http://127.0.0.1:5180`, `PORT=3333`, `LOG_LEVEL=info`.

- [x] **Step 2: `prisma/schema.prisma` e `prisma.config.ts`**
      Generator `prisma-client`, `output = "../src/database/generated/prisma"`, `moduleFormat = "cjs"`. Datasource `postgresql` sem `url` (vai no `prisma.config.ts` via `env('DATABASE_URL')`, com `schema` e `migrations.path = 'prisma/migrations'`). Conferir os nomes exatos dessas opções na documentação do Prisma 7.10 antes de escrever; se divergirem, seguir a documentação e manter os caminhos acima.
      Convenção: modelos em PascalCase com `@@map` snake_case plural; campos camelCase com `@map` snake_case; ids `String @id` (ULID gerado pela aplicação); datas `DateTime @db.Timestamptz(3)`.

| Modelo                                         | Campos                                                                                                                                                                                                                                                            |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User` (`users`)                               | `id`, `email` (único), `name`, `phone?`, `passwordHash?`, `provider` (enum `AuthProvider`: `email`, `google`, `github`), `role` (enum `Role`: `user`, `admin`, padrão `user`), `onboardingCompletedAt?`, `createdAt` (padrão `now()`), `updatedAt` (`@updatedAt`) |
| `OAuthIdentity` (`oauth_identities`)           | `id`, `userId` (FK `User`, `onDelete: Cascade`), `provider` (enum `OAuthProvider`: `google`, `github`), `subject`, `createdAt`; único `(provider, subject)`                                                                                                       |
| `RefreshToken` (`refresh_tokens`)              | `id`, `userId` (FK cascade), `tokenHash` (único), `familyId` (índice), `expiresAt`, `revokedAt?`, `replacedBy?`, `rotatedAt?`, `createdAt`                                                                                                                        |
| `PasswordResetToken` (`password_reset_tokens`) | `id`, `userId` (FK cascade), `tokenHash` (único), `expiresAt`, `usedAt?`, `createdAt`                                                                                                                                                                             |

- [x] **Step 3: `docker compose up -d`, copiar `.env.example` para `.env` com um `JWT_SECRET`, rodar `npm run db:migrate:dev -- --name init`**
      Expected: `prisma/migrations/<timestamp>_init/migration.sql` criado e aplicado; `src/database/generated/prisma` gerado.

- [x] **Step 4: Escrever `src/database/database.service.int.test.ts`**

```ts
it('commits a transaction', async () => {
  await service.transaction((tx) =>
    tx.user.create({
      data: {
        id: newId(),
        email: 'a@nortly.dev',
        name: 'A',
        provider: 'email',
      },
    }),
  );
  expect(await service.transaction((tx) => tx.user.count())).toBe(1);
});

it('rolls back when the callback throws', async () => {
  await expect(
    service.transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: newId(),
          email: 'b@nortly.dev',
          name: 'B',
          provider: 'email',
        },
      });
      throw new Error('boom');
    }),
  ).rejects.toThrow('boom');
  expect(await service.transaction((tx) => tx.user.count())).toBe(0);
});

it('end is idempotent', async () => {
  await service.end();
  await expect(service.end()).resolves.toBeUndefined();
});
```

(`service = new DatabaseService({ DATABASE_URL: db.url })` com `db = await createTestDatabase()` no `beforeEach`; `end()` + `drop()` no `afterEach`.)

- [x] **Step 5: Implementar `DatabaseService`, `DatabaseModule`, `tx.ts`**
      `new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) })`; `transaction` = `client.$transaction(fn)`; `ping` = `$queryRaw\`select 1\``; `end`=`$disconnect()`memoizado. Fechar no`AppModule.onApplicationShutdown`(como`R/api/src/app.module.ts`, sem telemetria).

- [x] **Step 6: Portar o harness**
  - `test/postgres.ts`: template `nortly_template`, databases `nortly_<id>`.
  - `test/global-setup.ts`: sobe só Postgres (sem MinIO); `prepareTemplate` cria `nortly_template` e roda `npx prisma migrate deploy` com `execFileSync` e `env: { ...process.env, DATABASE_URL: <url do template> }`.
  - `test/app.ts`: sem S3/AWS; `testEnv` = `NODE_ENV: 'test'`, `JWT_SECRET`, `AUTH_COOKIE_SECURE: 'false'`, `LOG_LEVEL: 'silent'`.
  - `vitest.config.mts`: projeto `integration` com `globalSetup: ['./test/global-setup.ts']`.

- [x] **Step 7: Readiness e testes de health**
      Portar `CheckReadinessUseCase` (+ teste unitário) e `GET /health/ready`. Portar `R/api/src/health/health.int.test.ts` inteiro e acrescentar:

```ts
it('answers malformed JSON with a 4xx api error', async () => {
  testApp = await createTestApp();
  const res = await testApp
    .request()
    .post('/health')
    .set('Content-Type', 'application/json')
    .send('{"broken"');
  expect(res.status).toBeGreaterThanOrEqual(400);
  expect(res.status).toBeLessThan(500);
  expect(res.body).toMatchObject({
    code: expect.stringMatching(/^http_4\d\d$/),
  });
});
```

- [x] **Step 8: Rodar `npm run check`** — Expected: verde (agora com `db:generate`, `test:int` e `build`).

- [x] **Step 9: Commit** — `feat: add prisma database layer, local postgres and integration harness`

---

### Task 4: Sessão por e-mail, refresh, logout e guards

**Files:**

- Create em `src/auth/`: `auth.module.ts`, `index.ts`, `cookies.ts` (+ teste), `session-issuer.ts`
- `interfaces/`: `user.repository.ts`, `refresh-token.repository.ts`, `password-hasher.ts`, `token-signer.ts`, `plan-tier-reader.ts`
- `repositories/`: `prisma-user.repository.ts`, `prisma-refresh-token.repository.ts`
- `services/`: `argon2-password-hasher.ts`, `jose-token-signer.ts`, `free-plan-tier-reader.ts` (+ testes dos dois primeiros)
- `domain/`: `dummy-password-hash.ts`, `refresh-reuse-window.ts` (+ teste), `user-view.ts` (+ teste)
- `dtos/auth.dto.ts`
- `use-cases/`: `login`, `get-current-user`, `logout`, `refresh-session` (`.use-case.ts` + `.use-case.test.ts`)
- `guards/`: `auth.guard.ts`, `roles.guard.ts` (+ testes)
- `controllers/auth.controller.ts`
- Test: `src/auth/auth.int.test.ts`, `test/session.ts`
- Modify: `src/app.module.ts` (`AuthModule`, `APP_GUARD` com `AuthGuard` e `RolesGuard`)

**Interfaces:**

- Consumes: `DatabaseService.transaction`, `Tx`, `Principal`, `Role`, erros e `normalizeEmail` da Task 2.
- Produces:
  - `accessCookieName = 'nortly_access'`, `refreshCookieName = 'nortly_refresh'`
  - `interface UserRecord { id: string; email: string; name: string; phone: string | null; passwordHash: string | null; provider: 'email' | 'google' | 'github'; role: Role; onboardingCompletedAt: Date | null }`
  - `UserRepository { findById(tx, id): Promise<UserRecord | null>; findByEmail(tx, email): Promise<UserRecord | null>; create(tx, user: NewUser): Promise<UserRecord> }` com `NewUser = Pick<UserRecord, 'id' | 'email' | 'name' | 'provider'> & Partial<Pick<UserRecord, 'phone' | 'passwordHash' | 'role' | 'onboardingCompletedAt'>>`; token `USER_REPOSITORY`
  - `PlanTierReader { tierOf(tx: Tx, userId: string): Promise<'free' | 'paid'> }`, token `PLAN_TIER_READER`; `FreePlanTierReader` devolve sempre `'free'` (o Plano 4 troca pelo do `billing`)
  - `interface User { id: string; name: string; email: string; provider: 'email' | 'google' | 'github'; onboardingCompleted: boolean; plan: 'free' | 'paid' }` e `userResponseSchema` em `dtos/auth.dto.ts` (cópia de `/Users/devgabriel/Desktop/side-projects/nortly-web/src/features/auth/schemas/user.schema.ts`)
  - `toUser(record: UserRecord, plan: 'free' | 'paid'): User` em `domain/user-view.ts`
  - `SessionIssuer.issue(tx: Tx, user: Pick<UserRecord, 'id' | 'role'>, familyId?: string): Promise<SessionTokens>` (grava o refresh e assina o access) e `interface SignedInSession { user: User; access: string; refresh: string }`
  - `AccessClaims { sub: string; role: Role }`
  - `setSessionCookies(reply, env, tokens)`, `clearSessionCookies(reply, env)`; `index.ts` exporta `AuthModule`, guards, `SessionIssuer`, `USER_REPOSITORY`, `UserRepository`, `UserRecord`, `NewUser`, `PASSWORD_HASHER`, `PasswordHasher`, `PLAN_TIER_READER`, `PlanTierReader`, `User`, `toUser`, cookies

Endpoints:

| Rota                 | Acesso               | Corpo                 | Sucesso                             | Erros                                                                        |
| -------------------- | -------------------- | --------------------- | ----------------------------------- | ---------------------------------------------------------------------------- |
| `POST /auth/login`   | público              | `{ email, password }` | 200 `{ user }` + cookies            | 401 `invalid_credentials`; 422 `invalid_body`                                |
| `GET /auth/me`       | logado               | —                     | 200 `{ user }`                      | 401 `unauthenticated` (também se o usuário do token não existe mais)         |
| `POST /auth/refresh` | público              | — (cookie)            | 204 + cookies novos                 | 401 `refresh_token_missing`, `refresh_token_invalid`, `refresh_token_reused` |
| `POST /auth/logout`  | público, idempotente | —                     | 200 `{ ok: true }` + cookies limpos | —                                                                            |

- [x] **Step 1: Teste de cookies (`src/auth/cookies.test.ts`)**

```ts
it('uses AUTH_REFRESH_COOKIE_PATH for the refresh cookie', () => {
  const reply = { setCookie: vi.fn() };
  setSessionCookies(
    reply,
    { ...cookieEnv, AUTH_REFRESH_COOKIE_PATH: '/api/auth' },
    { access: 'a', refresh: 'r' },
  );
  expect(reply.setCookie).toHaveBeenCalledWith(
    'nortly_access',
    'a',
    expect.objectContaining({ path: '/', httpOnly: true, sameSite: 'lax' }),
  );
  expect(reply.setCookie).toHaveBeenCalledWith(
    'nortly_refresh',
    'r',
    expect.objectContaining({ path: '/api/auth', httpOnly: true }),
  );
});
```

- [x] **Step 2: Rodar o teste** — Expected: FAIL.

- [x] **Step 3: Portar `R/api/src/auth/cookies.ts`** com nomes `nortly_*` e path do refresh vindo de `env.AUTH_REFRESH_COOKIE_PATH` (incluir no `CookieEnv`). Rodar — Expected: PASS.

- [x] **Step 4: Testes unitários dos use-cases (fakes das interfaces, `CLOCK` controlado)**
      Portar os testes de `R/api/src/auth/use-cases/{login,get-current-user,logout,refresh-session}.use-case.test.ts`, removendo workspace/membership, e garantir estes casos:
  - `login`: `'  ANA@Nortly.dev '` + senha certa autentica a conta `ana@nortly.dev`; senha errada e e-mail inexistente lançam `invalid_credentials` (o hasher é chamado com `dummyPasswordHash` quando não há usuário); conta sem `passwordHash` (só OAuth) lança `invalid_credentials`; resposta traz `user.plan` vindo do `PlanTierReader`.
  - `get-current-user`: usuário inexistente lança `UnauthorizedError('unauthenticated', ...)`; `onboardingCompleted` é `onboardingCompletedAt !== null`.
  - `refresh-session`: os casos de rotação, reuso dentro de 30 s (token irmão, sem revogar) e reuso fora da janela (revoga família, `refresh_token_reused`) do arquivo portado.
  - `logout`: revoga o token apresentado; sem cookie não lança.

- [x] **Step 5: Rodar `npm test -- src/auth`** — Expected: FAIL.

- [x] **Step 6: Implementar interfaces, repositórios Prisma, services, domain, `SessionIssuer` e use-cases**
      Portar de `R/api/src/auth/` sem workspace. `SessionIssuer.issue` junta o `newRefreshToken` + `refreshTokens.create` + `signAccess` do catalogo-os num só método para ser reutilizado por login, OAuth e (Plano 2) cadastro. Use-cases recebem `Pick<DatabaseService, 'transaction'>`.

- [x] **Step 7: Guards, controller, `dtos/auth.dto.ts` e `auth.module.ts`**
      Portar `auth.guard.ts` (principal `{ userId: claims.sub, role: claims.role }`) e `roles.guard.ts`. Controller conforme a tabela de endpoints; corpo do login validado com `new ZodValidationPipe(loginBodySchema)` (`{ email: z.string(), password: z.string() }`; corpo ausente vira 422 `invalid_body`). Registrar `APP_GUARD` no `AppModule`.

- [x] **Step 8: `test/session.ts`**
      `createUser(testApp, overrides?: Partial<NewUser> & { password?: string }): Promise<UserRecord>` (padrão: e-mail `<id>@nortly.dev`, senha `nortly123`, `provider: 'email'`) e `signIn(testApp, email, password = 'nortly123'): Promise<supertest.Agent>`.

- [x] **Step 9: Escrever `src/auth/auth.int.test.ts`**
      Portar os cenários de `R/api/src/auth/auth.int.test.ts` que não envolvem workspace/convite e garantir:
  - login responde 200 com `userResponseSchema.parse(res.body)` válido e `Set-Cookie` com `nortly_access` (`HttpOnly`, `SameSite=Lax`, `Path=/`) e `nortly_refresh` (`Path=/auth`);
  - com `env: { AUTH_REFRESH_COOKIE_PATH: '/api/auth' }`, o `Set-Cookie` do refresh traz `Path=/api/auth`;
  - `'  ANA@Nortly.dev '` loga;
  - `POST /auth/login` sem corpo → 422 `invalid_body`;
  - `GET /auth/me` sem cookie → 401 `unauthenticated`; com cookie → 200 e `onboardingCompleted: false`, `plan: 'free'`;
  - refresh rotaciona (204, cookies novos, `me` segue 200); replay depois de 30 s (relógio falso via `CLOCK` sobrescrito no `Test.createTestingModule`, ou `vi.setSystemTime`) → 401 `refresh_token_reused`;
  - logout limpa cookies e o refresh antigo passa a dar 401 `refresh_token_invalid`;
  - `admin` vs `user` fica no teste unitário do `RolesGuard` (Step 7); nenhuma rota usa `@Roles` ainda.

- [x] **Step 10: Rodar `npm run check`** — Expected: verde.

- [x] **Step 11: Commit** — `feat: add email session with refresh rotation and global guards`

---

### Task 5: OAuth simulado (Google e GitHub)

**Files:**

- Create em `src/auth/`: `interfaces/oauth-provider.ts`, `interfaces/oauth-identity.repository.ts`, `services/fake-oauth-provider.ts` (+ teste), `repositories/prisma-oauth-identity.repository.ts`, `use-cases/oauth-login.use-case.ts` (+ teste)
- Modify: `dtos/auth.dto.ts`, `controllers/auth.controller.ts`, `auth.module.ts`, `index.ts`, `auth.int.test.ts`

**Interfaces:**

- Consumes: `SessionIssuer.issue`, `UserRepository`, `PlanTierReader`, `toUser` (Task 4).
- Produces:
  - `type OAuthProviderName = 'google' | 'github'`; `interface OAuthProfile { subject: string; email: string; name: string }`
  - `OAuthProvider { resolve(provider: OAuthProviderName, emailHint: string | null): Promise<OAuthProfile> }`, token `OAUTH_PROVIDER`
  - `OAuthIdentityRepository { findUserId(tx, provider, subject): Promise<string | null>; link(tx, identity: { id; userId; provider; subject }): Promise<void> }`, token `OAUTH_IDENTITY_REPOSITORY`
  - `OAuthLoginUseCase.execute({ provider: OAuthProviderName; emailHint: string | null }): Promise<SignedInSession>` — exportado no `index.ts` (o Plano 2 reusa no cadastro com Google/GitHub)
  - `demoIdentity = { email: 'ana@nortly.dev', name: 'Ana' }` exportado de `services/fake-oauth-provider.ts` via `index.ts` (o seed usa)

Regras:

- `FakeOAuthProvider` recebe `Pick<Env, 'NODE_ENV'>`. Sem dica, ou com `NODE_ENV === 'production'`: devolve `{ subject: 'fake-demo', email: 'ana@nortly.dev', name: 'Ana' }`. Com dica fora de produção: `{ subject: 'fake:' + normalizeEmail(hint), email: normalizeEmail(hint), name: <parte antes do @, cortada em 24> }`.
- `OAuthLoginUseCase`, numa transação: identidade `(provider, subject)` existe → esse usuário; senão usuário com o e-mail existe → vincula a identidade a ele; senão cria usuário (`provider` = o provedor, `name` do perfil, sem senha, onboarding pendente) e vincula. Depois `SessionIssuer.issue`.
- `POST /auth/oauth/:provider`: público; `:provider` validado (`google | github`, senão 422 `invalid_provider`); corpo opcional `{ email?: string }` validado como e-mail quando presente (inválido → 422 `invalid_body`); resposta 200 `{ user }` + cookies.

- [x] **Step 1: Testes unitários**

```ts
it('returns the demo identity without a hint', async () => {
  expect(await provider('development').resolve('google', null)).toEqual({
    subject: 'fake-demo',
    email: 'ana@nortly.dev',
    name: 'Ana',
  });
});

it('derives a stable identity from the hint outside production', async () => {
  expect(await provider('development').resolve('github', '  Bia@Mail.com ')).toEqual({
    subject: 'fake:bia@mail.com',
    email: 'bia@mail.com',
    name: 'bia',
  });
});

it('ignores the hint in production', async () => {
  expect((await provider('production').resolve('google', 'bia@mail.com')).email).toBe(
    'ana@nortly.dev',
  );
});
```

`oauth-login.use-case.test.ts`: identidade existente reaproveita o usuário sem criar; e-mail existente vincula sem criar usuário; nada existente cria usuário com `provider: 'github'`, `passwordHash: null`, `onboardingCompletedAt: null`; segunda chamada com a mesma dica devolve o mesmo `user.id`.

- [x] **Step 2: Rodar** — Expected: FAIL.

- [x] **Step 3: Implementar provider, repositório, use-case, DTO e rota.**

- [x] **Step 4: Casos de integração em `auth.int.test.ts`**
  - `POST /auth/oauth/google` sem corpo com uma conta `ana@nortly.dev` criada por `createUser` → 200 e `user.email === 'ana@nortly.dev'`;
  - `POST /auth/oauth/github` com `{ email: 'nova@mail.com' }` → cria conta com `onboardingCompleted: false`; logout; mesma chamada → mesmo `user.id`;
  - `POST /auth/oauth/facebook` → 422 `invalid_provider`.

- [x] **Step 5: Rodar `npm run check`** — Expected: verde.

- [x] **Step 6: Commit** — `feat: add simulated google and github sign-in`

---

### Task 6: Esqueci a senha e e-mail simulado

**Files:**

- Create `src/mail/`: `mail.module.ts`, `index.ts`, `interfaces/mailer.ts`, `services/log-mailer.ts` (+ teste)
- Create em `src/auth/`: `interfaces/password-reset-token.repository.ts`, `repositories/prisma-password-reset-token.repository.ts`, `use-cases/request-password-reset.use-case.ts` (+ teste)
- Modify: `dtos/auth.dto.ts`, `controllers/auth.controller.ts`, `auth.module.ts` (importa `MailModule`), `auth.int.test.ts`, `src/app.module.ts`

**Interfaces:**

- Produces:
  - `interface MailMessage { to: string; subject: string; text: string }`; `Mailer { send(message: MailMessage): Promise<void> }`, token `MAILER`; `LogMailer` (portar `R/api/src/mail/services/log-mailer.ts`: fora de produção loga `to`, `subject`, `text`; em produção só `to` e `subject`)
  - `PasswordResetTokenRepository { create(tx, token: { id; userId; tokenHash; expiresAt }): Promise<void> }`, token `PASSWORD_RESET_TOKEN_REPOSITORY`
  - `RequestPasswordResetUseCase.execute({ email: string }): Promise<void>`

Regras:

- `POST /auth/password/forgot { email }`: público; sempre 200 `{ ok: true }` (exceto corpo inválido → 422 `invalid_body`).
- Só envia e-mail se existir usuário com o e-mail normalizado **e** `passwordHash` não nulo. Grava o token com `hashToken(raw)`, `expiresAt = now + PASSWORD_RESET_TTL_MINUTES`. O envio acontece depois do commit; falha do mailer é logada em `warn` e não muda a resposta.
- E-mail: assunto `Redefinir sua senha no Nortly`; texto com o link `${APP_URL}/redefinir-senha?token=<raw>`. (A tela e o endpoint de confirmação estão no backlog.)

- [x] **Step 1: Testes unitários do use-case**

```ts
it('sends a reset link to an email account', async () => {
  await useCase.execute({ email: '  ANA@Nortly.dev ' });
  expect(mailer.send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: 'ana@nortly.dev',
      text: expect.stringContaining('http://127.0.0.1:5180/redefinir-senha?token='),
    }),
  );
  expect(resetTokens.create).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      expiresAt: new Date(now.getTime() + 60 * 60_000),
    }),
  );
});

it('does nothing for an unknown email', async () => {
  await useCase.execute({ email: 'ninguem@nortly.dev' });
  expect(mailer.send).not.toHaveBeenCalled();
});

it('does nothing for an oauth-only account', async () => {
  await useCase.execute({ email: 'oauth@nortly.dev' });
  expect(mailer.send).not.toHaveBeenCalled();
});

it('swallows mailer failures', async () => {
  mailer.send.mockRejectedValue(new Error('smtp down'));
  await expect(useCase.execute({ email: 'ana@nortly.dev' })).resolves.toBeUndefined();
});
```

- [x] **Step 2: Rodar** — Expected: FAIL.

- [x] **Step 3: Implementar `mail`, repositório, use-case e rota.**

- [x] **Step 4: Integração:** `POST /auth/password/forgot` com e-mail existente e com e-mail inexistente respondem o mesmo `200 { ok: true }`; com corpo `{}` → 422 `invalid_body`; uma linha em `password_reset_tokens` só no primeiro caso (consultar pelo `DatabaseService` do app de teste).

- [x] **Step 5: Rodar `npm run check`** — Expected: verde.

- [x] **Step 6: Commit** — `feat: add forgot-password flow with simulated mailer`

---

### Task 7: Seed mínimo e documentação do repositório

**Files:**

- Create: `src/database/seed.ts`, `src/database/seed-guard.ts` (+ teste), `src/database/seed-users.ts`
- Create: `CLAUDE.md`, `docs/adr/0001-architecture.md`, `README.md`

**Interfaces:**

- Consumes: `Argon2PasswordHasher`, `demoIdentity`, `PrismaClient` gerado.
- Produces: `npm run db:seed` que zera e repopula o banco local; base que os Planos 2–4 estendem (cada plano acrescenta um `seed-<domínio>.ts` chamado pelo `seed.ts`).

- [x] **Step 1: Teste do guard**

```ts
it('refuses to seed in production', () => {
  expect(() => assertSeedAllowed('production')).toThrow(/production/);
});
it('allows development', () => {
  expect(() => assertSeedAllowed('development')).not.toThrow();
});
```

- [x] **Step 2: Rodar** — Expected: FAIL. **Step 3: Implementar `assertSeedAllowed(nodeEnv: string | undefined): void`.** Rodar — Expected: PASS.

- [x] **Step 4: `seed.ts` e `seed-users.ts`**
      `seed.ts`: lê `DATABASE_URL`/`NODE_ENV` de `process.env`, chama `assertSeedAllowed`, abre `PrismaClient` com o adapter, faz `TRUNCATE` de todas as tabelas do schema `public` exceto `_prisma_migrations` (lista consultada em `pg_tables`, `RESTART IDENTITY CASCADE`) e chama `seedUsers(prisma, hasher)`. Usuários:
  - Ana: `ana@nortly.dev`, senha `nortly123`, nome `Ana`, `provider: 'email'`, `role: 'user'`, `onboardingCompletedAt` = agora, telefone `+5511999990000`; identidades OAuth `google` e `github` com `subject: 'fake-demo'`.
  - Admin: `admin@nortly.dev`, senha `nortly123`, nome `Admin`, `role: 'admin'`, onboarding concluído.

- [x] **Step 5: Verificação manual**
      Run: `docker compose up -d && npm run db:migrate && npm run db:seed && npm run dev`, depois em outro terminal:
      `curl -i -c /tmp/nortly.txt -X POST http://127.0.0.1:3333/auth/login -H 'content-type: application/json' -d '{"email":"ana@nortly.dev","password":"nortly123"}'` e `curl -b /tmp/nortly.txt http://127.0.0.1:3333/auth/me`
      Expected: 200 com `"onboardingCompleted":true` e `"plan":"free"`. Rodar `npm run db:seed` de novo e repetir: mesmo resultado (idempotente).

- [x] **Step 6: Documentação**
  - `CLAUDE.md` no formato de `R/api/CLAUDE.md`: comandos, pré-requisitos (`docker compose up -d`, `.env` com `JWT_SECRET` de `openssl rand -hex 32`), receita de módulo, camadas e lint (com a regra do client do Prisma), regras, sessão (cookies `nortly_*`, `AUTH_REFRESH_COOKIE_PATH=/api/auth` no local por causa do proxy do Vite), testes, portas com adapter fake (`OAuthProvider`, `Mailer`, `PlanTierReader`), link para a spec, o roadmap e o backlog em `docs/`.
  - `docs/adr/0001-architecture.md`: monolito modular no padrão do catalogo-os; Prisma no lugar do Drizzle (decisão do dono), isolado em `src/database` e `repositories/`; schema único (sem tenant); sessão JWT em cookie + refresh; integrações simuladas atrás de interface; fuso `America/Sao_Paulo`.
  - `README.md`: três linhas com o que é e como subir.

- [x] **Step 7: Rodar `npm run check`** — Expected: verde.

- [x] **Step 8: Commit** — `chore: add development seed and repository docs`
