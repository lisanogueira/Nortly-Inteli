# Nortly — Plano 3: redefinir senha, bio do mentor, perfil público e trilha concluída

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechar as pendências de conta e perfil do backlog. Redefinir senha de ponta a ponta, matando também os access tokens já emitidos. Mentor verificado edita a bio. Quem não é mentor ganha perfil público com as flags de privacidade aplicadas. `/trilha/concluida` com trilha inacabada volta para a trilha.

**Architecture:** A API segue a receita de módulo do `CLAUDE.md`.

- O reset é um use-case novo no `auth`. Ele grava a senha, consome o token, invalida os outros tokens, revoga as sessões e invalida o `AccessCache` do Plano 1 depois do commit.
- O `AuthGuard` passa a ler um `AccessSnapshot` (estado da conta + `passwordChangedAt`) e recusa JWT emitido antes da troca de senha.
- A bio é um use-case no `mentorship`, com a rota HTTP `PATCH /profile/mentor-bio` num controller desse módulo.
- O perfil de não mentor é um helper novo no `community` (`PersonViews`), no mesmo molde do `MentorViews`. A identidade e a visibilidade vêm do `PublicProfiles`, e as figurinhas vêm de um repositório que lê `sticker_unlocks`.
- No web, cada tela segue a receita de feature.

**Tech Stack:** a do Plano 4 de 2026-10-21 (NestJS 12, Fastify 5, Prisma 7, zod 4, vitest, Testcontainers). No web: React 19, TanStack Router e Query, react-hook-form, zod, i18next. Sem dependência nova.

**Spec:** `docs/superpowers/specs/2026-10-26-backlog-e-troca-de-trilha-design.md`, seções 4.2, 4.3, 4.4, 4.5 e 4.8. Leia também:

- ADR 0003 (`docs/adr/0003-social-privacy-and-account-closure.md`)
- ADR 0005 (`docs/adr/0005-admin-session-and-audit.md`)
- `CLAUDE.md` da API e do web

`W/` = `/Users/devgabriel/Desktop/side-projects/nortly-web`.

**Depende de:**

- **Plano 1:** `AccessCache` em `src/auth/access-cache.ts`, exportado no `src/auth/index.ts`, com `invalidate(userId: string): void`. Também `rateLimits.passwordReset` (`{ max: 10, timeWindow: 15 * 60_000 }`, já declarado em `src/config/rate-limits.ts`), o decorator `@RateLimit(rule)` de `src/common/rate-limit.decorator.ts` e o env `RATE_LIMIT_ENABLED` (o app de teste roda com `'false'`; o teste de limite sobe com `createTestApp({ env: { RATE_LIMIT_ENABLED: 'true' } })`). No Plano 1, `AccessCache.accessOf(userId: string): Promise<AccessState>` e o store guarda `CachedAccess { state: AccessState; expiresAt: number }` (`src/auth/interfaces/access-state-store.ts`).
- **Plano 2:** remoção do mock do web do aluno. Por isso este plano não cria handler de MSW, e o web roda só contra a API real.

## Global Constraints

- Todas as regras do `CLAUDE.md` da API e do web valem:
  - Sem comentários no código.
  - Até 250 linhas por arquivo.
  - Arquivos e pastas em `kebab-case`.
  - `interface` para objeto e `type` para união.
  - Sem `any`, `as` ou `@ts-ignore`.
  - Erro de negócio sempre por `AppError`.
  - Validação por `ZodValidationPipe`.
  - O `Tx` só é repassado. O Prisma fica só em `database/` e `repositories/`.
  - Texto visível do web sempre via `t()`.
  - Estilo só com tokens do tema.
- Datas sempre pelo `Clock`, nunca por `new Date()` em use-case ou helper.
- Dentro de uma transação, chamadas que compartilham o `Tx` rodam em série (`await` uma a uma, nunca `Promise.all`).
- Números do produto em `src/config/product-rules.ts`. Este plano acrescenta `passwordMinLength: 8` e `mentorBioMaxLength: 600`.
- Códigos de erro deste plano:
  - 422 `reset_token_invalid`, com a mensagem `The reset link is invalid or expired` em todos os casos.
  - 403 `not_a_mentor`, com a mensagem `Only verified mentors can edit the bio`.
  - 422 `invalid_body` (padrão do pipe).
- O reset responde 204 e não abre sessão.
- Rate limit de `POST /auth/password/reset`: 10 a cada 15 minutos por IP.
- Testes de integração parseiam `res.body` com o schema zod do `dtos/` antes de ler campos. Erros são conferidos com `toMatchObject({ code })`.
- Web sem suíte de testes: a definição de pronto é `npm run check` do web verde e a captura descrita na task.
  - A captura usa `node scripts/shoot-route.ts`, com `npm run dev` no web e a API real (`npm run dev` na API, banco com `npm run db:seed`).
  - Rota nova só entra no `src/app/route-tree.gen.ts` depois de rodar o gerador: suba `npm run dev` uma vez ou rode `npm run build`, e faça commit do arquivo gerado.
- `npm run check` verde ao fim de cada task, no repositório que a task altera. Marcar os checkboxes ao concluir.
- Commits em inglês (Conventional Commits), terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Tasks de API commitam no `nortly-api` e tasks de web no `nortly-web`.

## Decisões deste plano

1. **`AccessSnapshot` no lugar de `AccessState` no guard.** `AccountStatus.accessOf` passa a devolver `{ state: AccessState; passwordChangedAt: Date | null }`. `AccessState` não muda, porque sanções, admin e testes já dependem dele. O `AccessCache` do Plano 1 guarda `AccessState`; a Task 1 troca `CachedAccess` para `{ snapshot: AccessSnapshot; expiresAt: number }` e `AccessCache.accessOf` para `Promise<AccessSnapshot>`. A regra de suspensão vencida do cache passa a olhar `snapshot.state`.
2. **Comparação em segundos.** O `iat` do JWT é em segundos inteiros, e `passwordChangedAt` em milissegundos. O token é recusado quando `issuedAt < Math.floor(passwordChangedAt / 1000)`. Um token emitido no mesmo segundo da troca sobrevive. Sem isso, um login logo depois do reset, ou o token do cadastro, poderia ser recusado. A janela de menos de 1 s é aceita.
3. **Token velho é 401 `unauthenticated`.** É o mesmo código de hoje, então o refresh silencioso do web tenta `POST /auth/refresh`, recebe 401 (família revogada) e cai em `/sessao-expirada`. Em rota `@Public()`, o token velho é tratado como anônimo.
4. **Hash fora da transação.** O argon2 é lento, então `ResetPasswordUseCase` gera o hash antes de abrir a transação.
5. **Token consumido uma vez só, mesmo em corrida.** `markUsed` faz `updateMany where id and usedAt null` e devolve `true` só se atualizou uma linha. Quem perde a corrida recebe 422 `reset_token_invalid`. Conta fechada também dá 422.
6. **Cache invalidado depois do commit.** Invalidar antes do commit deixaria uma requisição concorrente regravar o `passwordChangedAt` antigo no cache.
7. **Bio no módulo `mentorship`.** A spec permite isso. `UpdateMentorBioUseCase` e o controller `MentorBioController` (`@Controller('profile')`, rota `PATCH mentor-bio`) moram no `mentorship`. Assim não é preciso helper novo nem dependência nova do `profile`. A resposta é o `MentorshipState`, que ganha `bio: string | null` (preenchido só para `verified`).
8. **Contrato de pessoa.** `visibility` passa a ser `'private' | 'mentor' | 'person'`, e o antigo `'public'` vira `'mentor'`. Na variante `person`:
   - `title` é `string | null`.
   - `stickers` é `{ id: string; unlockedAt: string }[]`, em ordem de `unlockedAt`.
   - `links` usa o mesmo `mentorLinks` do `community`.
   - Para o próprio dono, as flags valem como `defaultPrivacy`, como o `MentorViews` já faz.
9. **Figurinhas de outra pessoa vêm de `sticker_unlocks`.** O `community` não pode depender do `album`, porque o `album` já depende do `community` (daria ciclo). Por isso um repositório do `community` lê `sticker_unlocks`, que é leitura cruzada permitida pela ADR 0002. A linha é gravada pelo `AlbumBuilder` quando o dono abre o álbum ou o shell revela figurinhas. Uma figurinha ganha e nunca vista pode faltar no perfil de outra pessoa, e isso é aceito.
10. **Ordem das regras de visibilidade em `GetPersonUseCase`.**
    1. Pessoa inexistente, conta fechada ou bloqueada por quem vê: 404 `person_not_found`.
    2. `!identity.profileVisible`: `private`.
    3. Mentor verificado: `mentor`.
    4. Qualquer outro caso: `person`.
11. **Aviso no login.** `/entrar?senhaRedefinida=true` mostra um aviso de senha redefinida. A rota valida a busca com zod (`senhaRedefinida: z.boolean().optional().catch(undefined)`).

## Review Focus

1. **Token roubado depois do reset.** Uma sessão aberta antes do reset (access e refresh) chama `GET /auth/me` e `POST /auth/refresh`. Esperado: 401 nas duas, e um login novo com a senha nova funciona na hora. Teste na Task 2 (integração) e na Task 1 (guard).
2. **Login no mesmo segundo do reset.** Um JWT emitido no mesmo segundo de `passwordChangedAt` continua aceito. Teste na Task 1.
3. **Link reaproveitado ou em corrida.** O mesmo token é usado duas vezes em série e em paralelo, e um token mais antigo é usado depois do novo. Esperado: um 204 e o resto 422 `reset_token_invalid`. Teste na Task 2.
4. **Perfil que vaza.** Uma pessoa sem mentoria desliga cada flag, ou desliga `showAvatar`. Esperado: nenhum campo escondido aparece na resposta de outra pessoa (varredura serializada), e com `showAvatar` desligado sai só `{ id, name }`. Teste na Task 6.
5. **Bio de quem não é mentor.** Candidato `pending`, `refused` ou sem mentoria chama `PATCH /profile/mentor-bio`, e uma bio de 601 caracteres ou só com espaços é enviada. Esperado: 403 `not_a_mentor` e 422 `invalid_body`, sem gravar nada. Teste na Task 4.

## File Structure

API (`nortly-api`):

- `src/auth/domain/access-state.ts`: ganha `AccessSnapshot` e `issuedBeforePasswordChange`.
- `src/auth/interfaces/token-signer.ts`, `src/auth/services/jose-token-signer.ts` e `test/fakes/token-signer.ts`: `verify` devolve `VerifiedClaims` (com `issuedAt`).
- `src/auth/interfaces/account-sanction.repository.ts`, `src/auth/repositories/prisma-account-sanction.repository.ts` e `test/fakes/account-sanction-repository.ts`: `AccountFacts` ganha `passwordChangedAt`.
- `src/auth/account-access.ts`, `src/auth/account-status.ts`, `src/auth/guards/auth.guard.ts` e `src/auth/access-cache.ts` (do Plano 1): passam a usar o snapshot.
- `src/auth/use-cases/reset-password.use-case.ts` (novo) e o teste ao lado.
- `src/auth/interfaces/password-reset-token.repository.ts`, `src/auth/repositories/prisma-password-reset-token.repository.ts` e `test/fakes/password-reset-token-repository.ts` (novo).
- `src/auth/interfaces/user.repository.ts`, `src/auth/repositories/prisma-user.repository.ts` e `test/fakes/user-repository.ts`: ganham `changePassword`.
- `src/auth/dtos/auth.dto.ts`, `src/auth/controllers/auth.controller.ts`, `src/auth/auth.module.ts`.
- `src/auth/password-reset.int.test.ts` (novo) e `test/password-reset.ts` (novo).
- `src/mentorship/use-cases/update-mentor-bio.use-case.ts` (novo), `src/mentorship/controllers/mentor-bio.controller.ts` (novo), `src/mentorship/dtos/mentorship.dto.ts`, `src/mentorship/domain/mentorship-state.ts` e `src/mentorship/mentorship.module.ts`.
- `src/community/person-views.ts` (novo), `src/community/domain/person-view.ts` (novo), `src/community/interfaces/person-sticker.repository.ts` (novo), `src/community/repositories/prisma-person-sticker.repository.ts` (novo), `test/fakes/person-sticker-repository.ts` (novo), `src/community/dtos/people.dto.ts`, `src/community/use-cases/get-person.use-case.ts`, `src/community/community.module.ts` e `test/community-setup.ts`.
- `src/config/product-rules.ts` e `src/onboarding/use-cases/register.use-case.ts`: `passwordMinLength`.
- Docs: `CLAUDE.md`, `docs/backlog.md` e `docs/adr/0003-social-privacy-and-account-closure.md`.

Web (`W/`):

- `src/routes/redefinir-senha.tsx` (novo) e `src/routes/entrar.tsx`.
- `src/features/auth/`: página, hook, schema, service, interface e i18n do reset; aviso no login.
- `src/features/mentorship/`: cartão e hook da bio; `bio` no schema e na interface do estado.
- `src/features/community/`: variante `person` (schema, interface, cartão, página e i18n).
- `src/routes/_app/trilha.concluida.tsx`, `src/features/trail/hooks/use-trail-completed.ts` e `src/features/trail/pages/trail-completed-page.tsx`.
- `scripts/shoot-route.ts`: login por e-mail opcional (`LOGIN_EMAIL`).
- `CLAUDE.md` do web: rota pública nova.

---

### Task 1: Access token emitido antes da troca de senha é recusado

**Files:**

- Modify: `src/auth/domain/access-state.ts` (+ `access-state.test.ts`)
- Modify: `src/auth/interfaces/token-signer.ts`, `src/auth/services/jose-token-signer.ts` (+ `jose-token-signer.test.ts`) e `test/fakes/token-signer.ts`
- Modify: `src/auth/interfaces/account-sanction.repository.ts`, `src/auth/repositories/prisma-account-sanction.repository.ts` e `test/fakes/account-sanction-repository.ts`
- Modify: `src/auth/account-access.ts` (+ teste), `src/auth/account-status.ts` (+ `account-status.test.ts`) e `src/auth/access-cache.ts` (Plano 1, só o tipo guardado)
- Modify: `src/auth/guards/auth.guard.ts` (+ `auth.guard.test.ts`)

**Interfaces:**

- Consumes: `AccessCache` do Plano 1 (só o tipo do valor guardado muda).
- Produces:
  - `interface AccessSnapshot { state: AccessState; passwordChangedAt: Date | null }`, em `domain/access-state.ts`.
  - `issuedBeforePasswordChange(issuedAtSeconds: number, passwordChangedAt: Date | null): boolean`, em `domain/access-state.ts`.
  - `interface VerifiedClaims extends AccessClaims { issuedAt: number }`, em `interfaces/token-signer.ts`. `TokenSigner.verify(token: string): Promise<VerifiedClaims | null>`.
  - `AccountFacts` ganha `passwordChangedAt: Date | null`.
  - `AccountAccess.snapshot(tx: Tx, userId: string, at: Date): Promise<AccessSnapshot>`.
  - `AccountStatus.accessOf(userId: string): Promise<AccessSnapshot>`.

- [x] **Step 1: Testes de domínio em `access-state.test.ts`**

```ts
it('flags a token issued in an earlier second than the password change', () => {
  const changedAt = new Date('2026-10-26T12:00:00.900Z');
  expect(issuedBeforePasswordChange(Date.parse('2026-10-26T11:59:59Z') / 1000, changedAt)).toBe(
    true,
  );
  expect(issuedBeforePasswordChange(Date.parse('2026-10-26T12:00:00Z') / 1000, changedAt)).toBe(
    false,
  );
  expect(issuedBeforePasswordChange(0, null)).toBe(false);
});
```

- [x] **Step 2: Testes do guard em `auth.guard.test.ts`.** No `setup`, `account` passa a ser `{ snapshot: AccessSnapshot }`, começando em `{ state: { status: 'open' }, passwordChangedAt: null }`, e o fake de `status` devolve o snapshot. O `FakeTokenSigner` grava `issuedAt = Math.floor(now.getTime() / 1000)` no `issued`, e o `setup` assina o token com `new Date('2026-10-26T12:00:00Z')`. Testes novos:
  - `rejects a token issued before the password change`: `passwordChangedAt = 2026-10-26T12:00:05Z`. A rota privada rejeita com `{ status: 401, code: 'unauthenticated' }` e `findPrincipal(cls)` é `null`.
  - `accepts a token issued in the same second as the password change`: `passwordChangedAt = 2026-10-26T12:00:00.700Z`. Resolve `true`.
  - `treats a token issued before the password change as anonymous on a public route`: `openRoute` resolve `true` sem principal.
- [x] **Step 3: Rodar `npm run test -- src/auth/domain/access-state src/auth/guards/auth.guard`.** Expected: FAIL (`issuedBeforePasswordChange` não existe; `issuedAt` ausente).
- [x] **Step 4: Implementar.**
  - `JoseTokenSigner.verify`: o `payloadSchema` ganha `iat: z.number().int()`, e o retorno vira `{ sub, role, issuedAt: iat }`.
  - O select de `findFacts` ganha `passwordChangedAt: true`.
  - `AccountAccess.snapshot`: lê `findFacts`. Sem facts, devolve `{ state: { status: 'closed' }, passwordChangedAt: null }`. Com facts, devolve o estado de `accessStateOf` e o `passwordChangedAt`. `state` continua existindo para os outros consumidores.
  - `AccountStatus.accessOf` chama `snapshot`, e o `AccessCache` guarda `AccessSnapshot`.
  - `AuthGuard`: o principal só é gravado quando `snapshot.state.status === 'open'` e `!issuedBeforePasswordChange(claims.issuedAt, snapshot.passwordChangedAt)`. Token velho segue o mesmo caminho de "sem token": aberto se for `@Public()`, senão 401 `unauthenticated`. `accessDenial` continua valendo para suspensa e banida.
  - Ajustar `account-status.test.ts` para o snapshot: `toEqual({ state: { status: 'open' }, passwordChangedAt: ... })`.
- [x] **Step 5: Rodar `npm run test`.** Expected: PASS.
- [ ] **Step 6: Rodar `npm run check`.** Expected: verde. A suíte de integração de `auth` e de sanções continua passando sem alteração. (não rodado: sem Docker (integração e build completo))
- [x] **Step 7: Commit:** `feat(auth): reject access tokens issued before the last password change`

---

### Task 2: `POST /auth/password/reset`

**Files:**

- Create: `src/auth/use-cases/reset-password.use-case.ts` e `reset-password.use-case.test.ts`
- Create: `test/fakes/password-reset-token-repository.ts`, `test/password-reset.ts` e `src/auth/password-reset.int.test.ts`
- Modify: `src/auth/interfaces/password-reset-token.repository.ts` e `src/auth/repositories/prisma-password-reset-token.repository.ts`
- Modify: `src/auth/interfaces/user.repository.ts`, `src/auth/repositories/prisma-user.repository.ts` e `test/fakes/user-repository.ts`
- Modify: `src/auth/dtos/auth.dto.ts`, `src/auth/controllers/auth.controller.ts` e `src/auth/auth.module.ts`
- Modify: `src/config/product-rules.ts` e `src/onboarding/use-cases/register.use-case.ts` (troca a constante local `minPasswordLength` por `productRules.passwordMinLength`)
- Modify: `CLAUDE.md` (seção Sessão) e `docs/backlog.md`

**Interfaces:**

- Consumes:
  - `AccessCache.invalidate(userId: string): void` (Plano 1).
  - `RefreshTokenRepository.revokeAllForUser(tx, userId, at)`.
  - `PasswordHasher.hash(plain)`.
  - `hashToken` de `src/common/ids`.
- Produces:
  - `PasswordResetTokenRecord { id: string; userId: string; expiresAt: Date; usedAt: Date | null }`.
  - `PasswordResetTokenRepository.findByHash(tx: Tx, tokenHash: string): Promise<PasswordResetTokenRecord | null>`.
  - `PasswordResetTokenRepository.markUsed(tx: Tx, id: string, at: Date): Promise<boolean>`.
  - `PasswordResetTokenRepository.invalidateOpenForUser(tx: Tx, userId: string, at: Date): Promise<void>`.
  - `UserRepository.changePassword(tx: Tx, id: string, change: { passwordHash: string; changedAt: Date }): Promise<void>`.
  - `ResetPasswordUseCase.execute(input: { token: string; password: string }): Promise<void>`.
  - `resetPasswordBodySchema = z.object({ token: z.string().min(1).max(256), password: z.string().min(productRules.passwordMinLength).max(1024) })` e `type ResetPasswordBody`.

- [x] **Step 1: Testes unitários em `reset-password.use-case.test.ts`.** Montagem:
  - `fakeDatabase()`, `FakeUserRepository` (com `ana` em `passwordHash: 'hashed:nortly123'`) e o `FakePasswordResetTokenRepository` novo (mapa por `tokenHash`; `markUsed` só atualiza se `usedAt` for nulo).
  - `FakeRefreshTokenRepository`, `FakePasswordHasher` e `FakeClock(now)`.
  - `accessCache = { invalidate: vi.fn() }`.

  Casos:
  - `changes the password, uses the token and revokes every session`:
    - `users.findById(..., 'user-ana')` traz o hash novo.
    - `users.passwordChangedAt.get('user-ana')` é `now`.
    - O registro do token tem `usedAt: now`.
    - `revokeAllForUser` foi chamado com `('user-ana', now)`.
    - `accessCache.invalidate` foi chamado com `'user-ana'`.
  - `rejects unknown, used and expired tokens with the same error`: os três rejeitam com `{ status: 422, code: 'reset_token_invalid', message: 'The reset link is invalid or expired' }`, e nada muda.
  - `rejects a token that expires exactly now`.
  - `invalidates the other open reset tokens of the person`: depois do reset, o segundo token de Ana tem `usedAt: now`.
  - `rejects the token of a closed account`.
  - `accepts the token once when markUsed loses the race`: `markUsed` devolve `false`, o use-case rejeita com `reset_token_invalid` e não chama `changePassword`.
  - `invalidates the access cache only after the commit`: com `fakeDatabase` rejeitando a transação, `invalidate` não é chamado.

- [x] **Step 2: Rodar `npm run test -- src/auth/use-cases/reset-password`.** Expected: FAIL (módulo não existe).
- [x] **Step 3: Implementar.**
  - Hash antes da transação (Decisão 4).
  - Dentro da transação, nesta ordem:
    1. `findByHash(hashToken(token))`.
    2. Valida o token (`usedAt` nulo e `expiresAt > now`) e confere `users.isOpen`.
    3. `markUsed`.
    4. `changePassword`.
    5. `invalidateOpenForUser`.
    6. `revokeAllForUser`.
  - Depois do commit, `accessCache.invalidate(userId)`.
  - No Prisma:
    - `markUsed` é `updateMany({ where: { id, usedAt: null }, data: { usedAt: at } })` e devolve `count === 1`.
    - `invalidateOpenForUser` é `updateMany({ where: { userId, usedAt: null }, data: { usedAt: at } })`.
    - `changePassword` faz `update` de `passwordHash` e `passwordChangedAt`.
- [x] **Step 4: Rodar o teste unitário.** Expected: PASS.
- [x] **Step 5: Rota.** No `AuthController`:

```ts
@Public()
@Post('password/reset')
@HttpCode(HttpStatus.NO_CONTENT)
async resetPassword(
  @Body(new ZodValidationPipe(resetPasswordBodySchema)) body: ResetPasswordBody,
): Promise<void> {
  await this.resetPasswordUseCase.execute(body);
}
```

Aplique `@RateLimit(rateLimits.passwordReset)` na rota, como o Plano 1 fez em `POST /auth/password/forgot`. Registre `ResetPasswordUseCase` no `auth.module.ts`. O controller tem que continuar com até 250 linhas.

- [x] **Step 6: Testes de integração em `src/auth/password-reset.int.test.ts`.** O helper `test/password-reset.ts` fornece `issueResetToken(testApp, userId, { expiresAt?, usedAt? }): Promise<string>`: gera o token bruto por `newToken()` e grava a linha com `hashToken`. Casos:
  - `resets the password from the e-mailed link`:
    - App com `overrides: [{ provide: MAILER, useValue: mailer }]`, sendo `mailer` um `FakeMailer`.
    - `POST /auth/password/forgot`, e o token é lido do `?token=` em `mailer.sent[0].text`.
    - `POST /auth/password/reset` com `{ token, password: 'nova-senha-1' }` dá 204.
    - Login com `seedPassword` dá 401 `invalid_credentials`; com `nova-senha-1` dá 200.
  - `ends the sessions opened before the reset`:
    - Faz `signIn`. Assina um access velho por `app.get<TokenSigner>(TOKEN_SIGNER).sign({ sub: user.id, role: 'user' }, 900, new Date(Date.now() - 60_000))` e manda no cookie `nortly_access`.
    - Depois do reset: `GET /auth/me` com esse cookie dá 401 `unauthenticated`, e `POST /auth/refresh` do agente antigo dá 401.
  - `answers 422 reset_token_invalid for unknown, used and expired tokens`: usa `issueResetToken` com `usedAt` e com `expiresAt` no passado.
  - `accepts the same token once when two resets race`: com `Promise.all` de dois `POST`, os status ordenados são `[204, 422]`.
  - `rejects a short password and a missing token with 422 invalid_body`: senha `'1234567'` e corpo `{ password: 'nova-senha-1' }`.
  - `limits resets per IP`: o 11º pedido em sequência dá 429 `rate_limited`. App próprio do teste com `createTestApp({ env: { RATE_LIMIT_ENABLED: 'true' } })`, como em `rate-limit.int.test.ts` do Plano 1.
- [ ] **Step 7: Rodar `npm run test:int -- src/auth/password-reset`.** Expected: PASS. (não rodado: sem Docker)
- [x] **Step 8: Docs.**
  - Na seção Sessão do `CLAUDE.md`, acrescente uma frase: `POST /auth/password/reset` é público, responde 204, consome o token uma vez, invalida os outros, revoga as famílias de refresh, grava `passwordChangedAt`, e o `AuthGuard` recusa JWT com `iat` anterior a ele.
  - No `docs/backlog.md`, tire o item "Redefinir senha na API".
- [ ] **Step 9: Rodar `npm run check`.** Expected: verde. (não rodado: sem Docker (typecheck, lint, format, estrutura e unit rodados))
- [x] **Step 10: Commit:** `feat(auth): reset the password from the e-mailed token and end every session`

---

### Task 3: Tela `/redefinir-senha` no web

**Files (em `W/`):**

- Create: `src/routes/redefinir-senha.tsx`
- Create: `src/features/auth/pages/reset-password-page.tsx` e `src/features/auth/hooks/use-reset-password-page.ts`
- Modify: `src/features/auth/schemas/auth-forms.schema.ts`, `services/auth.service.ts`, `interfaces/user.interface.ts`, `i18n/pt-br.ts` e `index.ts`
- Modify: `src/routes/entrar.tsx`, `src/features/auth/pages/login-page.tsx` e `src/features/auth/hooks/use-login-page.ts` (aviso)
- Modify: `src/app/route-tree.gen.ts` (gerado) e `CLAUDE.md` do web (lista de rotas públicas)

**Interfaces:**

- Consumes: `POST /auth/password/reset` (Task 2).
- Produces:
  - `authService.resetPassword(input: ResetPasswordInput): Promise<void>`, com `ResetPasswordInput { token: string; password: string }`.
  - `resetPasswordFormSchema`: `password` com `min(8, 'Use pelo menos 8 caracteres.')` e `confirm`, com `refine` de igualdade e mensagem `'As senhas não conferem.'` em `confirm`.
  - `ResetPasswordPage({ token }: { token: string | undefined })`.
  - `LoginPage({ passwordReset }: { passwordReset: boolean })`.

- [x] **Step 1: Rota pública.** `redefinir-senha.tsx` tem:
  - `validateSearch: z.object({ token: z.string().optional().catch(undefined) })`.
  - O mesmo `beforeLoad` de `esqueci-senha.tsx` (logado é redirecionado).
  - Um componente que passa `Route.useSearch().token` para `ResetPasswordPage`.

  `entrar.tsx` ganha `validateSearch: z.object({ senhaRedefinida: z.boolean().optional().catch(undefined) })` e passa `passwordReset={search.senhaRedefinida === true}` para `LoginPage`.

- [x] **Step 2: Hook `useResetPasswordPage(token)`.** Devolve uma união por `status`:
  - `'invalid'`: sem token, ou quando a API responde `reset_token_invalid`.
  - `'form'`: com `form`, `submitting`, `submit` e o erro raiz genérico.

  O sucesso faz `navigate({ to: '/entrar', search: { senhaRedefinida: true } })`. Outros erros põem `t('errors.generic')` no `root`.

- [x] **Step 3: Página.** Segue o molde de `forgot-password-page.tsx`, com `AuthLayout`, `AuthHeading`, `TextField` `type="password"` e `autoComplete="new-password"`, `FormError` e `Button`.
  - Estado `invalid`: ícone de alerta num bloco `bg-erro-tint` e o texto `reset.invalidBody`.
  - Os dois estados têm um link para `/esqueci-senha` (`reset.requestNew`) e um para `/entrar`.

  Chaves novas em `auth.reset`:

| Chave          | Texto                                                              |
| -------------- | ------------------------------------------------------------------ |
| `title`        | Criar senha nova                                                   |
| `lead`         | Escolha uma senha com pelo menos 8 caracteres.                     |
| `password`     | Senha nova                                                         |
| `confirm`      | Repita a senha nova                                                |
| `submit`       | Salvar senha                                                       |
| `invalidTitle` | Este link não vale mais                                            |
| `invalidBody`  | O link expirou ou já foi usado. Peça um novo para criar sua senha. |
| `requestNew`   | Pedir link novo                                                    |
| `back`         | Voltar para entrar                                                 |

Em `auth.login`, a chave nova `passwordReset` é "Senha redefinida. Entre com a senha nova.", mostrada com `role="status"` no topo do login quando `passwordReset`.

- [x] **Step 4: Gerar a árvore de rotas, atualizar o `CLAUDE.md` do web e rodar `npm run check`.** No `CLAUDE.md`, a frase das rotas fora de `_app` passa a listar `entrar`, `cadastro` (redirect), `esqueci-senha`, `redefinir-senha` e `onboarding`. Expected: verde.
- [ ] **Step 5: Captura.** Com a API e o web rodando, peça o link por `POST /api/auth/password/forgot` para `ana@nortly.dev` e copie o token do log do `LogMailer` da API. Depois rode, em ordem: (não rodado: API não sobe (sem Docker))
  1. `ANON=true node scripts/shoot-route.ts "/redefinir-senha?token=<token>" design-diff/reset-form.png`: formulário visível.
  2. `ANON=true node scripts/shoot-route.ts "/redefinir-senha" design-diff/reset-invalid.png`: estado de link inválido.
  3. Envie a senha nova pelo navegador. A tela cai em `/entrar` com o aviso.
  4. Login com a senha nova funciona.
  5. Volte a senha de Ana com `npm run db:seed`.
- [x] **Step 6: Commit (web):** `feat(auth): add the reset password page and the notice on sign in`
- [x] **Step 7: Backlog (API).** Tire de `docs/backlog.md` o item "Tela de redefinir senha". Commit no `nortly-api`: `docs(backlog): drop the reset password screen`.

---

### Task 4: `PATCH /profile/mentor-bio`

**Files:**

- Create: `src/mentorship/use-cases/update-mentor-bio.use-case.ts` (+ teste) e `src/mentorship/controllers/mentor-bio.controller.ts`
- Modify: `src/mentorship/dtos/mentorship.dto.ts`, `src/mentorship/domain/mentorship-state.ts` (+ `mentorship-state.test.ts`), `src/mentorship/mentorship-states.ts` e `src/mentorship/mentorship.module.ts`
- Modify: `src/config/product-rules.ts`
- Test: `src/mentorship/mentorship.int.test.ts`
- Modify: `docs/backlog.md` (bio e notificações de mentoria)

**Interfaces:**

- Consumes:
  - `MentorshipRepository.find(tx, userId)`.
  - `MentorshipRepository.setBio(tx, userId, bio)`.
  - `MentorshipStates.of(tx, userId)`.
- Produces:
  - `mentorBioBodySchema = z.object({ bio: z.string().trim().min(1).max(productRules.mentorBioMaxLength) })` e `type MentorBioBody`.
  - `mentorshipStateSchema` ganha `bio: z.string().nullable()`.
  - `UpdateMentorBioUseCase.execute(userId: string, input: MentorBioBody): Promise<MentorshipState>`.
  - `PATCH /profile/mentor-bio` → 200 `MentorshipState`.

- [x] **Step 1: Testes.**
  - `mentorship-state.test.ts`: `bio` é a bio do registro quando `status === 'verified'`, e `null` em `pending`, `refused` e sem registro. `MentorshipStateInput` ganha `bio: string`.
  - `update-mentor-bio.use-case.test.ts`, com `mentorshipKit()` de `test/mentorship-setup.ts`:
    - `saves the bio of a verified mentor and returns the state`: o estado sai com `bio: 'Ensino back-end.'`.
    - `refuses anybody who is not a verified mentor`: sem registro e com `pending` rejeitam com `{ status: 403, code: 'not_a_mentor' }`, e `setBio` não é chamado.
- [x] **Step 2: Rodar os unitários.** Expected: FAIL.
- [x] **Step 3: Implementar.**
  - O use-case faz numa transação: `find` → confere `verified` → `setBio` → `states.of`.
  - `MentorBioController` tem `@Controller('profile')` e `@Patch('mentor-bio')`, e lê o principal com `getPrincipal(cls)`.
  - Registre o controller e o use-case no `mentorship.module.ts`.
  - `mentorshipState` recebe `bio`, e `MentorshipStates.of` passa `record.bio` adiante.
  - Acrescente `mentorBioMaxLength: 600` em `product-rules.ts`.
- [x] **Step 4: Rodar os unitários.** Expected: PASS.
- [x] **Step 5: Integração em `mentorship.int.test.ts`.**
  - `lets a verified mentor edit the bio and shows it on the public profile`:
    - `carlaAgent` → `PATCH /profile/mentor-bio` com `{ bio: '  Ensino APIs.  ' }` → 200, e `mentorshipStateSchema.parse(...).bio` é `'Ensino APIs.'`.
    - `GET /community/people/:carlaId` como outra pessoa traz `mentor.bio` igual a esse valor. Leia o corpo com o schema da Task 6 se ela já tiver sido feita; antes disso, com `toMatchObject`.
  - `refuses the bio of a non mentor and an invalid body`:
    - Pessoa sem mentoria → 403 `not_a_mentor`.
    - Carla com `'x'.repeat(601)` e com `'   '` → 422 `invalid_body`.
  - `requires a session`: sem cookie → 401.
- [ ] **Step 6: Rodar `npm run test:int -- src/mentorship/mentorship`.** Expected: PASS. (não rodado: sem Docker)
- [x] **Step 7: Backlog.**
  - Tire o item "Fluxo de bio do mentor".
  - Troque o item "Notificações de mentoria" por um registro de decisão, sem checkbox: "Notificações de mentoria: decidido não usar a preferência `mentors`. As duas decisões notificam com `preference: null`, porque o aviso sobre a própria candidatura ou trilha é transacional. O web já esconde a preferência."
- [ ] **Step 8: Rodar `npm run check`.** Expected: verde. (não rodado: sem Docker (typecheck, lint, format, estrutura e unit rodados))
- [x] **Step 9: Commit:** `feat(mentorship): let a verified mentor edit the bio`

---

### Task 5: Campo de bio em `/perfil/mentoria`

**Files (em `W/`):**

- Create: `src/features/mentorship/components/mentor-bio-card.tsx` e `src/features/mentorship/hooks/use-mentor-bio-form.ts`
- Modify: `src/features/mentorship/pages/mentorship-page.tsx`, `schemas/mentorship.schema.ts`, `interfaces/mentorship.interface.ts`, `services/mentorship.service.ts` e `i18n/pt-br.ts`
- Modify: `scripts/shoot-route.ts`

**Interfaces:**

- Consumes: `PATCH /profile/mentor-bio` e `bio` em `GET /mentorship` (Task 4).
- Produces:
  - `MentorshipState.bio: string | null`.
  - `mentorshipService.updateBio(bio: string): Promise<MentorshipState>`.
  - `mentorBioFormSchema = z.object({ bio: z.string().trim().min(1, 'Escreva sua bio.').max(600, 'Use até 600 caracteres.') })`.
  - `useMentorBioForm(mentorship: MentorshipState)`: devolve `{ form, saving, length, submit }`.

- [x] **Step 1: Contrato.** `bio: z.string().nullable()` entra no `mentorshipStateSchema` e na interface. `updateBio` faz `http.patch('/profile/mentor-bio', { bio })` e parseia com `mentorshipStateSchema`.
- [x] **Step 2: Hook.** Usa react-hook-form com `zodResolver(mentorBioFormSchema)` e `defaultValues: { bio: mentorship.bio ?? '' }`. `length` é `form.watch('bio').length`. Em sucesso, `queryClient.setQueryData(mentorshipKeys.state(), state)` e `toast.success(t('bio.saved'))`; `onError` faz `toast.error(t('bio.error'))`.
- [x] **Step 3: Cartão.** `MentorBioCard` é visual puro: `Card` com `textarea` no mesmo padrão de `application-form.tsx` (label, `aria-invalid`, mensagem de erro), contador `{{count}}/600` e `Button` de salvar. Na `MentorshipView`, o estado `verified` passa a renderizar `<MentorVerified />` seguido do cartão, e o hook é chamado no componente da página que já recebe `mentorship`. Chaves em `mentorship.bio`:

| Chave         | Texto                                                      |
| ------------- | ---------------------------------------------------------- |
| `title`       | Sua bio                                                    |
| `lead`        | Aparece no seu perfil público, para quem procura mentoria. |
| `placeholder` | Conte o que você faz e como pode ajudar.                   |
| `counter`     | {{count}}/600                                              |
| `save`        | Salvar bio                                                 |
| `saved`       | Bio salva.                                                 |
| `error`       | Não deu para salvar a bio. Tente de novo.                  |

- [x] **Step 4: `shoot-route.ts`.** Com `LOGIN_EMAIL` definido, o login vai por e-mail em vez de Google:
  1. Clique em "Entrar com e-mail".
  2. Preencha "E-mail" com `LOGIN_EMAIL` e "Senha" com `LOGIN_PASSWORD`, que vale `nortly123` por padrão.
  3. Clique em "Entrar".

  O `console.log` inicial passa a citar só `npm run dev`.

- [x] **Step 5: Rodar `npm run check` no web.** Expected: verde.
- [ ] **Step 6: Captura.** `LOGIN_EMAIL=carla@nortly.dev node scripts/shoot-route.ts /perfil/mentoria design-diff/mentor-bio.png` mostra o cartão com a bio do seed. Edite a bio pelo navegador e confira que ela aparece em `/pessoas/<id da Carla>` logado como Ana. O id sai de `docker compose exec postgres psql -U postgres -d nortly -c "select id from users where email = 'carla@nortly.dev'"`. (não rodado: API não sobe (sem Docker))
- [x] **Step 7: Commit (web):** `feat(mentorship): edit the mentor bio on the mentorship page`

---

### Task 6: Perfil público de quem não é mentor (API)

**Files:**

- Create: `src/community/domain/person-view.ts` (+ teste), `src/community/person-views.ts` (+ teste), `src/community/interfaces/person-sticker.repository.ts`, `src/community/repositories/prisma-person-sticker.repository.ts` e `test/fakes/person-sticker-repository.ts`
- Modify: `src/community/dtos/people.dto.ts`, `src/community/use-cases/get-person.use-case.ts` (+ teste), `src/community/community.module.ts` e `test/community-setup.ts` (`personStickers` e `personViews` no kit)
- Test: `src/community/people.int.test.ts` e `src/shell/privacy-sweep.int.test.ts`
- Modify: `docs/adr/0003-social-privacy-and-account-closure.md` e `docs/backlog.md`

**Interfaces:**

- Consumes:
  - `PublicProfiles.identities(tx, viewerId, ids)` e `PublicProfiles.privacyOf(tx, ids)`.
  - `Profiles.find(tx, userId)`.
  - `XpLedger.totals(tx, userId, at)` (`.level.level`) e `StudyDays.streak(tx, userId, at)` (`.current`).
  - `mentorLinks(connections, privacy)` de `community/domain/mentor-links.ts`.
  - `defaultPrivacy`.
- Produces:
  - `PersonSticker { id: string; unlockedAt: Date }`.
  - `PersonStickerRepository.unlockedOf(tx: Tx, userId: string): Promise<PersonSticker[]>` (ordem `unlockedAt asc`) e o token `PERSON_STICKER_REPOSITORY`.
  - `interface PersonView { id: string; name: string; avatarUrl: string | null; careerId: string | null; title: string | null; level: number | null; streakDays: number | null; stickers: { id: string; unlockedAt: string }[]; links: MentorLink[] }`.
  - `personView(identity: PublicIdentity, privacy: PrivacySettings, facts: { jobTitle: string; connections: ProfileConnections; level: number; streakDays: number; stickers: PersonSticker[] }): PersonView`, em `domain/person-view.ts`.
  - `PersonViews.one(tx: Tx, viewerId: string, personId: string, at: Date): Promise<PersonView | null>`.
  - `personSchema` e `personProfileSchema` com as variantes `private`, `mentor` e `person`. Com isso, `type PersonProfile` muda.

- [x] **Step 1: Testes de domínio em `person-view.test.ts`.**
  - `shows every field when every flag is on`.
  - `hides each field behind its flag`. Com cada flag desligada, o campo correspondente zera:
    - `showJobTitle` → `title: null`
    - `showLevelStreak` → `level: null` e `streakDays: null`
    - `showStickers` → `stickers: []`
    - `showLinkedin` e `showGithub` → `links: []`
  - `turns an empty job title into null`.
  - `takes careerId and avatarUrl from the public identity`: a identidade já vem com `careerId: null` quando `showCareer` está desligado.
- [x] **Step 2: Testes de `GetPersonUseCase` (atualiza `get-person.use-case.test.ts`).** O kit ganha `kit.personStickers` (fake) e `kit.getPerson` montado com `PersonViews`.
  - `shows the mentor variant for a verified mentor`: `{ visibility: 'mentor', mentor: { id: 'carla' } }`.
  - `shows the person variant for anybody else with a visible profile`: Bia tem `jobTitle` salvo e uma figurinha `welcome` no fake. O resultado é `{ visibility: 'person', person: { id: 'bia', title: ..., stickers: [{ id: 'welcome', unlockedAt: ... }] } }`.
  - `shows only id and name when showAvatar is off`: vale para Bia e para Carla, com `{ visibility: 'private', id, name }`.
  - `shows the owner the full person view even with every flag off`.
  - O teste de 404 continua igual.
- [x] **Step 3: Rodar `npm run test -- src/community`.** Expected: FAIL.
- [x] **Step 4: Implementar.**
  - `PersonViews.one` lê, em série, a identidade e a privacidade (`defaultPrivacy` para o próprio dono), o perfil, os totais, o streak e as figurinhas. Devolve `null` sem identidade ou com `!identity.profileVisible`.
  - `GetPersonUseCase` segue a Decisão 10.
  - O Prisma de `unlockedOf` é `tx.stickerUnlock.findMany({ where: { userId }, orderBy: { unlockedAt: 'asc' }, select: { stickerId: true, unlockedAt: true } })`, mapeado para `{ id: stickerId, unlockedAt }`.
  - O dto serializa `unlockedAt` com `toISOString()`.
  - Registre `PersonViews` e `{ provide: PERSON_STICKER_REPOSITORY, useClass: PrismaPersonStickerRepository }` no `community.module.ts`.
- [x] **Step 5: Rodar os unitários.** Expected: PASS.
- [x] **Step 6: Integração.**
  - `people.int.test.ts`:
    - O teste `gives a public profile to a visible mentor...` passa a esperar `visibility: 'mentor'` para Carla e `visibility: 'person'` para Bia, com `person.name === 'Bia'` e `careerId: 'back-end'`.
    - O teste de mentor com foto escondida continua `private`.
  - `privacy-sweep.int.test.ts`:
    - O teste do próprio dono passa a esperar `visibility: 'mentor'`.
    - Teste novo `never leaks a hidden field of a person who is not a mentor`. Caio (`caio@nortly.dev`, carreira `cloud`):
      - Grava `PATCH /profile/about` com `jobTitle: 'Analista secreto'`, conecta o GitHub (`POST /profile/connections/github`) e abre `GET /album` para gravar figurinhas.
      - Desliga `showCareer`, `showJobTitle`, `showLevelStreak`, `showStickers`, `showLinkedin` e `showGithub`.
      - Como Ana, `GET /community/people/:caioId` sai `visibility: 'person'` com `careerId`, `title`, `level` e `streakDays` nulos, `stickers: []` e `links: []`.
      - O JSON serializado não contém `cloud`, `Analista secreto` nem o handle do GitHub.
      - Com `showAvatar` desligado, o mesmo pedido sai `{ visibility: 'private', id, name: 'Caio' }`.
      - Como Caio, a mesma rota traz `careerId: 'cloud'` e `title: 'Analista secreto'`.
- [ ] **Step 7: Rodar `npm run test:int -- src/community/people src/shell/privacy-sweep`.** Expected: PASS. (não rodado: sem Docker)
- [x] **Step 8: Docs.**
  - Na ADR 0003, em "Identidade pública", acrescente que o perfil de outra pessoa tem três variantes (`private`, `mentor` e `person`), sendo a de quem não é mentor com cada campo atrás da sua flag, e que as figurinhas vêm de `sticker_unlocks`.
  - No `docs/backlog.md`, tire o item "Perfil público de pessoa que não é mentora".
- [ ] **Step 9: Rodar `npm run check`.** Expected: verde. (não rodado: sem Docker (typecheck, lint, format, estrutura e unit rodados))
- [x] **Step 10: Commit:** `feat(community): give people who are not mentors a public profile behind their privacy flags`

---

### Task 7: Perfil de outra pessoa no web (variantes `mentor` e `person`)

Rode esta task logo depois da Task 6. Entre as duas, o web quebra em `/pessoas/$personId`, porque o contrato mudou.

**Files (em `W/`):**

- Create: `src/features/community/components/person-profile-card.tsx` e `src/features/community/components/profile-links.tsx` (lista de links extraída de `public-profile-card.tsx`)
- Create: `src/features/community/interfaces/person.interface.ts` (reescrito) e `src/features/community/schemas/person.schema.ts` (reescrito)
- Modify: `src/features/community/components/public-profile-card.tsx` (usa `ProfileLinks`), `pages/person-page.tsx` e `i18n/pt-br.ts`

**Interfaces:**

- Consumes:
  - `GET /community/people/:personId` (Task 6).
  - `StickerCard`, `unlockedSticker` e `stickerIdSchema` de `@/features/album`.
- Produces:
  - `interface Person { id: string; name: string; avatarUrl: string | null; careerId: CareerId | null; title: string | null; level: number | null; streakDays: number | null; stickers: { id: StickerId; unlockedAt: string }[]; links: ProfileLink[] }`.
  - `type PersonProfile = { visibility: 'private'; id: string; name: string } | { visibility: 'mentor'; mentor: Mentor } | { visibility: 'person'; person: Person }`.
  - `PersonProfileCard({ person, onBlock, onReport })`.
  - `ProfileLinks({ links, note }: { links: ProfileLink[]; note: string })`.

- [x] **Step 1: Contrato.** Atualize o schema e a interface conforme acima. O schema de `person` usa `stickerIdSchema` para o `id`.
- [x] **Step 2: Componentes.**
  - `PersonProfileCard` segue o molde de `PublicProfileCard`, sem os blocos exclusivos de mentor (selo, estatísticas e recomendações). Tem:
    - `PersonHeader` com `isMentor={false}` e `avatarUrl`.
    - Título com a nota `person.titleSelf` quando `title` não é nulo.
    - Chips de carreira, nível e streak quando não nulos.
    - Grade de `StickerCard` com `unlockedSticker(id)` em `size="sm"`, quando `stickers.length > 0`.
    - `ProfileLinks` com `person.linksNoteNeutral`.
    - `PersonActions`.
  - `PersonBody` ganha um ramo para cada `visibility`.

  Chaves novas e alteradas em `community.person`:

| Chave                | Texto                                                               |
| -------------------- | ------------------------------------------------------------------- |
| `titleSelf`          | Cargo informado pela pessoa                                         |
| `stickers`           | Figurinhas                                                          |
| `linksNoteNeutral`   | Mostrado porque a pessoa escolheu mostrar. Nada além disso aparece. |
| `privacy` (alterada) | O perfil de {{name}} é privado.                                     |

- [x] **Step 3: Rodar `npm run check` no web.** Expected: verde.
- [ ] **Step 4: Captura.** Pegue os ids pelo `psql` do compose (`select id, email from users where email in ('carla@nortly.dev', 'bia@nortly.dev')`). Como Ana: (não rodado: API não sobe (sem Docker))
  - `node scripts/shoot-route.ts /pessoas/<id da Carla> design-diff/person-mentor.png`: perfil de mentora, igual à prancha `design-source/web/perfil-de-outra-pessoa.png`.
  - `node scripts/shoot-route.ts /pessoas/<id da Bia> design-diff/person-public.png`: perfil de pessoa, com nível, streak e figurinhas.

  Desligue a foto da Bia (`LOGIN_EMAIL=bia@nortly.dev` e o toggle em `/perfil/privacidade`) e confira, pela captura, o estado de perfil privado.

- [x] **Step 5: Commit (web):** `feat(community): show the public profile of people who are not mentors`

---

### Task 8: `/trilha/concluida` com trilha inacabada volta para a trilha

**Files (em `W/`):**

- Modify: `src/routes/_app/trilha.concluida.tsx`, `src/features/trail/hooks/use-trail-completed.ts` e `src/features/trail/pages/trail-completed-page.tsx`
- Modify (API): `docs/backlog.md`

**Interfaces:**

- Consumes: 409 `trail_not_completed` de `GET /trail/completion` e `ApiError` de `@/shared/lib/api-error`.
- Produces: `TrailCompletedState` ganha `{ status: 'notCompleted' }`.

- [x] **Step 1: Loader.** O loader passa a ser `async`:

```ts
loader: async ({ context }) => {
  try {
    await context.queryClient.query(trailCompletionQueryOptions());
  } catch (error) {
    if (error instanceof ApiError && error.code === 'trail_not_completed') throw redirect({ to: '/' });
  }
},
```

- [x] **Step 2: Hook e página.**
  - Quando `query.error` é `ApiError` com `code === 'trail_not_completed'`, o hook devolve `{ status: 'notCompleted' }`. Isso cobre o refetch sem passar pelo loader.
  - A página trata esse estado antes do de erro, com `return <Navigate to="/" replace />`.
  - Os outros erros continuam no `StatePanel` de offline.
- [x] **Step 3: Rodar `npm run check` no web.** Expected: verde.
- [ ] **Step 4: Captura.** `node scripts/shoot-route.ts /trilha/concluida design-diff/completed-unfinished.png` como Ana (trilha inacabada no seed) mostra a página da trilha, não o "Sem conexão". (não rodado: API não sobe (sem Docker))
- [x] **Step 5: Commit (web):** `fix(trail): send an unfinished trail back to the trail instead of the offline state`
- [x] **Step 6: Backlog (API).** Tire o item "`/trilha/concluida` com trilha inacabada". Commit no `nortly-api`: `docs(backlog): drop the unfinished trail completion item`.
