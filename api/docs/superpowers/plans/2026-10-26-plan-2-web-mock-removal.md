# Plano 2: remoção do mock do web do aluno

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Onde roda:** o plano fica nos docs do `nortly-api`, mas todas as tarefas rodam em `/Users/devgabriel/Desktop/side-projects/nortly-web`, e os commits vão para esse repositório. Caminhos sem prefixo são do `nortly-web`.

**Goal:** o web do aluno passa a rodar só contra a API real. O MSW do aluno sai, e os scripts de screenshot rodam com `npm run dev` + API local + seed.

**Architecture:** o mock do aluno é removido de ponta a ponta: pasta `src/mocks/`, bootstrap `enableMocking`, flag `env.apiMock` e os ramos que dependem dela. O admin mantém o mock dele (`admin/src/mocks`, `dev:admin:mock`, `build:admin:mock`). Os scripts de screenshot passam a entrar por e-mail como Ana, sem depender do `localStorage` do mock.

**Tech Stack:** React 19, Vite 8, TypeScript 6, MSW 2.15.0 (só admin), playwright-core.

**Spec:** `/Users/devgabriel/Desktop/side-projects/nortly-api/docs/superpowers/specs/2026-10-26-backlog-e-troca-de-trilha-design.md`, seções 4.14 e 4.13.

## Global Constraints

- Sem comentários no código.
- Camadas `app → routes → features → shared`. O lint (`boundaries/dependencies`) não pode ganhar exceção nova.
- Definição de pronto: `npm run check` e `npm run check:admin` verdes. O web não tem testes (decisão do dono).
- O admin fica como está: `admin/src/mocks`, `dev:admin:mock`, `build:admin:mock` e `adminEnv.apiMock` continuam.
- **Decisão sobre o `msw`:** o pacote `msw`, o bloco `"msw": { "workerDirectory": ["public"] }` do `package.json` e `public/mockServiceWorker.js` **ficam**. O admin importa o `msw` em `admin/src/mocks/browser.ts`, e o `admin/vite.config.ts` usa `publicDir: '../public'`, então o worker do admin é servido desse mesmo `public/`.
- Login de demo na API real: e-mail `ana@nortly.dev`, senha `nortly123`, do `npm run db:seed` do `nortly-api`.
- Commits em Conventional Commits, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **"Continuar com Google/GitHub" no `npm run dev`.** Agora esse botão sempre chama `authService.beginOAuth` e redireciona para a API. A pessoa espera cair logada como Ana pelo `FakeOAuthProvider`. A Tarefa 1, passo 5, verifica isso no navegador.
2. **Onboarding com OAuth.** No último passo, `use-account-step.ts` passa a sempre seguir `saveOAuthPhone` + `beginOAuth` para cadastro que não é por e-mail. A pessoa espera terminar o onboarding com o celular salvo. Verificado na Tarefa 1, passo 5.
3. **O admin em mock continua subindo.** `npm run dev:admin:mock` precisa registrar o worker em `/mockServiceWorker.js`. Verificado na Tarefa 1, passo 4.
4. **Telas que dependiam de estado do mock.** `trilha-de-mentor` injetava um registro em `nortly-mock:mentorship-v1`. Contra a API, a pessoa precisa ser mentora verificada de verdade. A Tarefa 2, passo 2, cobre esse caso.
5. **`/trilha/concluida` com a Ana do seed.** Se a trilha da Ana não estiver concluída no seed, a tela mostra hoje "Sem conexão". Depois do Plano de Web (spec 4.5), ela redireciona para `/`. O screenshot `trilha-concluida` reflete isso e não é um erro deste plano. A Tarefa 2, passo 4, registra o resultado.

---

## Estrutura de arquivos

- Remove: `src/mocks/` (pasta inteira), `src/app/enable-mocking.ts`.
- Modifica: `src/app/main.tsx`, `src/shared/lib/env.ts`, `src/features/auth/hooks/use-oauth.ts`, `src/features/onboarding/hooks/use-account-step.ts`, `eslint.config.ts`, `package.json` (só o script `dev:mock`).
- Modifica: `scripts/browser.ts`, `scripts/design-shoot.ts`, `scripts/shoot-route.ts`, `scripts/design-compare.ts`, `scripts/design-prepare/trilha-de-mentor.ts`.
- Modifica: `CLAUDE.md`, `.specs/features/admin-integration/web-impact.md:27`.

---

### Task 1: Tirar o MSW do app do aluno

**Files:**

- Delete: `src/mocks/`, `src/app/enable-mocking.ts`
- Modify: `src/app/main.tsx`: tirar o import e o `await enableMocking()`.
- Modify: `src/shared/lib/env.ts`: tirar `VITE_API_MOCK` do schema e `apiMock` do objeto. Fica `env = { apiUrl }`.
- Modify: `src/features/auth/hooks/use-oauth.ts:36-39`: `continueWith` passa a chamar só `authService.beginOAuth(provider)`. A `mutation` e o `onSuccess` saem, e `pendingProvider` passa a ser um estado local marcado antes do redirecionamento. `authService.oauth` só era usado aqui e sai do service. A chave `errors.oauth` do i18n fica se ainda tiver uso, e sai se não tiver.
- Modify: `src/features/onboarding/hooks/use-account-step.ts:83`: a condição vira `registration.method !== 'email'`.
- Modify: `eslint.config.ts`: tirar o elemento `{ type: 'mocks', pattern: 'src/mocks' }` (linha 134), a regra `from: { element: { type: 'mocks' } }` (linhas 237-246) e o override `files: ['src/mocks/**/*.ts']` (linhas 336-339). O `admin/eslint.config.ts` não muda.
- Modify: `package.json`: tirar o script `dev:mock`. `msw`, o bloco `"msw"` e os scripts do admin ficam.
- Modify: `CLAUDE.md`: linha 3, "MSW" sai da stack do aluno. Linha 10 sai (`dev:mock`). Linha 32 sai (descrição de `src/mocks/`).
- Modify: `.specs/features/admin-integration/web-impact.md:27`: a frase passa a dizer que o mock do aluno foi removido e que os itens novos não têm handler de mock.

**Interfaces:**

- Produces: `env` em `src/shared/lib/env.ts` com o formato `{ apiUrl: string }`. Não existe mais `env.apiMock` no app do aluno.

- [x] **Step 1: Apagar o mock e ajustar os arquivos acima**

- [x] **Step 2: Conferir que não sobrou referência no app do aluno**

Run: `grep -rn -e "apiMock" -e "VITE_API_MOCK" -e "@/mocks" -e "enable-mocking" -e "dev:mock" src scripts eslint.config.ts package.json CLAUDE.md`
Expected: nenhuma linha.

- [x] **Step 3: Rodar a definição de pronto**

Run: `npm run check && npm run check:admin`
Expected: os dois terminam com exit 0.

- [x] **Step 4: Conferir que o admin em mock sobe**

Run: `npm run dev:admin:mock`, abrir `http://127.0.0.1:5181` e entrar com o código `123456`.
Expected: o console do navegador não mostra erro de registro do service worker, e o painel carrega com dados fictícios.

- [ ] **Step 5: Conferir o app do aluno contra a API real**

Run: no `nortly-api`, `docker compose up -d && npm run db:seed && npm run dev`. No `nortly-web`, `npm run dev`. Abrir `http://127.0.0.1:5180/entrar`.
Expected:

- E-mail `ana@nortly.dev` com a senha `nortly123` cai em `/`, logada.
- Depois de sair, "Continuar com Google" volta logada como Ana.
- Um onboarding novo terminado por Google chega em `/` com o celular salvo em `/perfil`.

- [x] **Step 6: Commit**

```bash
git add -A src/mocks src/app src/shared/lib/env.ts src/features/auth src/features/onboarding eslint.config.ts package.json CLAUDE.md .specs/features/admin-integration/web-impact.md
git commit -m "refactor(web): remove the student MSW mock and run only against the API

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 2: Screenshots contra a API real

**Files:**

- Modify: `scripts/browser.ts`: adicionar `signInWithEmail(page: Page, baseUrl: string, email?: string, password?: string): Promise<void>`, com o padrão `ana@nortly.dev` / `nortly123`. A função vai para `${baseUrl}/entrar`, chama `skipTours`, clica em "Entrar com e-mail", preenche os campos de rótulo "E-mail" e "Senha", clica em "Entrar" e espera a URL sair de `/entrar`.
- Modify: `scripts/design-shoot.ts`: `signIn` passa a usar `signInWithEmail(page, baseUrl)`. A mensagem do `console.log` vira `design:shoot pede o app em npm run dev com a API local e o seed`.
- Modify: `scripts/shoot-route.ts`: o login usa `signInWithEmail(page, baseUrl, process.env['EMAIL'])`. Com isso, a verificação da spec 4.13 pode fotografar como outra pessoa, por exemplo `EMAIL=carla@nortly.dev` para a bio de mentor. `ANON=true` continua pulando o login. `FRESH` sai, porque cada execução já abre um contexto novo sem cookie. A mensagem vira `shoot-route pede o app em npm run dev com a API local e o seed`.
- Modify: `scripts/design-compare.ts`: só a mensagem do `console.log`, igual à do `design:shoot`.
- Modify: `scripts/design-prepare/trilha-de-mentor.ts`: tirar a escrita em `nortly-mock:mentorship-v1`. A preparação sai da sessão com `page.context().clearCookies()` (senão `/entrar` redireciona a Ana logada), entra com `signInWithEmail(page, origin, 'carla@nortly.dev')` (mentora verificada no seed) e vai para `/mentoria/trilha`. Os campos só são preenchidos se `getByLabel('Nome da trilha')` estiver visível, porque no seed a Carla já tem trilha enviada.
- Modify: `CLAUDE.md`: na linha 12, `(app em dev:mock)` vira `(app em npm run dev com a API local e o seed)`. A linha 16 vira "Login de demo (API local com `npm run db:seed`): ...", sem a frase "Para zerar o mock" e trocando "vale em `dev` e `dev:mock`" por "vale em `dev`". A linha de `shoot-route` documenta `EMAIL=<e-mail>`.

**Interfaces:**

- Consumes: app sem mock (Tarefa 1).
- Produces: `signInWithEmail(page, baseUrl, email?, password?)` em `scripts/browser.ts`.

- [x] **Step 1: Implementar `signInWithEmail` e trocar o login de `design-shoot.ts` e `shoot-route.ts`**

- [x] **Step 2: Reescrever `design-prepare/trilha-de-mentor.ts` e atualizar as mensagens e o `CLAUDE.md`**

- [x] **Step 3: Rodar a definição de pronto**

Run: `npm run check`
Expected: exit 0.

- [ ] **Step 4: Fotografar contra a API real**

Run: com a API local semeada e `npm run dev` de pé, rodar `npm run design:shoot`, depois `npm run design:compare`, e por fim `EMAIL=carla@nortly.dev node scripts/shoot-route.ts /perfil/mentoria design-diff/carla-mentoria.png`.
Expected:

- Um `design-diff/app/<nome>.png` para cada item de `scripts/design-screens.ts`, sem tela de login, de "Sem conexão" nem de erro.
- A única exceção aceita é `trilha-concluida`, se a trilha da Ana não estiver concluída no seed (ver Review Focus 5). Anotar o resultado no relatório da tarefa.
- O PNG da Carla mostra a área de mentor verificada.

- [x] **Step 5: Commit**

```bash
git add scripts CLAUDE.md
git commit -m "chore(scripts): shoot screens against the local API with e-mail sign-in

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Self-review

- **Cobertura da spec 4.14:** `src/mocks/`, `enable-mocking`, `dev:mock` e `VITE_API_MOCK` saem na Tarefa 1. A troca dos scripts de screenshot e o `CLAUDE.md` estão nas Tarefas 1 e 2. A permanência do admin e a decisão sobre o `msw` estão nas Global Constraints. "Antes das telas novas": este plano não depende de nenhum outro e roda primeiro.
- **Spec 4.13:** o `shoot-route` com `EMAIL` é a ferramenta que os outros planos usam na verificação no navegador.
- **Consistência:** `signInWithEmail` tem a mesma assinatura nas Tarefas 2 e no `trilha-de-mentor`.
