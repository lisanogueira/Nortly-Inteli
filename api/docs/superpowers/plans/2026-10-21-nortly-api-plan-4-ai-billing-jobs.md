# Nortly API — Plano 4: IA, plano, jobs e virada do web

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechar o backend e virar o web: plano pago com gateway falso e renovação, cota de IA por ferramenta e período, análise de currículo (PDF multipart até 5 MB) e entrevista, avatar no MinIO, jobs agendados em processo (renovação, lembrete diário, streak em risco, sala começando, expurgo), `GET /me/summary` completo, e o `nortly-web` usando a API real por padrão com refresh silencioso de sessão.

**Architecture:** Quatro módulos novos na receita dos Planos 1 a 3. `billing` é dono da assinatura, do período de uso e do consumo medido (`ai_usages`): uma única função de período (`usagePeriod`) e um único helper (`PlanUsage`) servem `/ai/usage`, `/plans` e a cota. `ai-tools` analisa currículo e entrevista atrás de portas (`PdfTextExtractor`, `ResumeAnalyzer`, `InterviewEvaluator`) e consome a cota pelo `PlanUsage`. `storage` é a porta `ObjectStorage` com adapter S3 (MinIO local). `jobs` só agenda: as rotinas são use-cases dos módulos donos (`billing`, `notifications`, `rooms`, `account`), idempotentes por `dedupeKey` ou atualização condicional, e um agendador em processo (`croner`) atrás da porta `JobScheduler` as dispara. Os adapters falsos do Plano 1 a 3 (`FreePlanTierReader`, `NoSavedResults`, `NoAiUsageFactsReader`) saem por `useExisting` apontando para os helpers reais, sem mexer em use-case.

**Tech Stack:** o do Plano 3 (NestJS 12, Fastify 5, Prisma 7.10.1, zod 4.6.5, vitest 5, Testcontainers). Dependências novas, versão exata fixada na instalação (`npm i -E`): `@fastify/multipart`, `@aws-sdk/client-s3`, `unpdf`, `croner`. No web: nenhuma.

**Spec:** `docs/superpowers/specs/2026-10-21-nortly-api-design.md` (seções 5.4 refresh no web, 5.5 analisador, avaliador, gateway e storage, 6 IA e plano, 7, 8 perguntas de entrevista, 9 itens 10 e 13, 10 e 13). Roadmap: `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md`. ADRs: `docs/adr/0001-architecture.md`, `docs/adr/0002-derived-progress.md`, `docs/adr/0003-social-privacy-and-account-closure.md`. Contrato no web (`W/` = `/Users/devgabriel/Desktop/side-projects/nortly-web`): `W/src/features/{ai-tools,plan,profile,shell,community,mentorship}/schemas/*.ts`, `W/src/features/*/services/*.service.ts`, `W/src/mocks/{ai-tools,plan,profile,shell,album,mentorship}.handlers.ts` e `W/src/mocks/{ai-tools.store,plan-store,profile-store}.ts`.

## Global Constraints

- Todas as regras do `CLAUDE.md` do repo valem (sem comentários, ≤ 250 linhas em `src/`, kebab-case, `interface`/`type`, sem `any`/`as`, imports relativos, `AppError`, `ZodValidationPipe`, `Tx` repassado, Prisma só em `database/` e `repositories/`, `@nestjs/common` fora de `interfaces/`, `entities/`, `domain/` e `dtos/`).
- Lint de camadas: `services/` só importa `interfaces/` do próprio módulo, `common` e `config` (nem `domain/`, nem outro serviço, nem `index` de outro módulo); quem precisa de outro módulo é helper da raiz. `domain/` é estrutural (não importa `interfaces/` nem outro módulo). Use-case nunca lê pelo `tx` (só repassa).
- Todo use-case tem `.use-case.test.ts` ao lado. Módulo com `controllers/` tem `<modulo>.module.ts` e `index.ts`.
- Respostas seguem os schemas zod do web citados em cada task, salvo os desvios de "Decisões". Mensagens de erro em inglês; `code` igual ao do mock onde o mock tem um.
- Testes de integração parseiam `res.body` com o schema zod do `dtos/` antes de ler campos; erros com `expect(res.body).toMatchObject({ code: '...' })`.
- **Testes de integração usam só Testcontainers** (Postgres 17 e, a partir da Task 6, MinIO), nunca o `docker compose`: o Postgres de dev pode estar ocupando a 5432 por outro checkout e isso não pode afetar `npm run check`. Tempo se controla gravando datas no banco ou passando `at` explícito aos use-cases de job, nunca com `sleep`.
- Números do produto só em `src/config/product-rules.ts`. Este plano acrescenta: `aiResumeMaxBytes: 5 * 1024 * 1024`, `aiResumeMinTextLength: 40`, `interviewQuestionCount: 5`, `interviewMaxAnswerSeconds: 90`, `interviewMaxMinutes: 10`, `refundDays: 7`, `avatarMaxDataUrlLength: 600_000`, `roomStartingLeadMinutes: 15`, `jobCatchUpMinutes: 10`. O preço é exceção: `PLAN_PRICE_CENTS` no env (padrão `1990`), porque a spec o quer configurável por ambiente.
- Fuso `America/Sao_Paulo` para mês da cota, aniversário da assinatura, lembrete diário, 21:30 do streak e horário de sala; sempre por `src/common/sao-paulo-time.ts`.
- Trava por usuário é `lockFor(tx, key)` de `src/database/advisory-lock.ts` (Task 1), chamada antes de contar o que a regra limita (push do dia, cota de IA, trilha em revisão, assinatura ativa).
- Envio externo (push, apagar objeto antigo no storage) acontece depois do commit; falha é logada em `warn` e nunca muda a resposta.
- Todo módulo novo que usa tempo registra `{ provide: CLOCK, useValue: systemClock }`. Use-cases de job recebem `at: Date` em `execute` (o `jobs` passa `clock.now()`), para o teste de integração controlar o instante.
- Migração por task: `npm run db:migrate:dev -- --name <nome>` e depois `npm run db:generate`. Se o `migrate dev` recusar por ser não interativo, gerar o SQL com `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script` numa pasta `prisma/migrations/$(date +%Y%m%d%H%M%S)_<nome>/migration.sql` e aplicar com `npm run db:migrate`. Nunca editar migração já commitada. Para isso o `migrate dev` precisa de um Postgres: usar o do compose numa porta livre (`POSTGRES_PORT`, Task 6) ou um container avulso.
- Web (Tasks 14 a 16): sem suíte de testes (`W/CLAUDE.md`); a definição de pronto é `npm run check` do web verde e a verificação manual descrita em cada task. Commits no repo do web, também em inglês.
- `npm run check` verde ao fim de cada task. Ao concluir cada task, marcar os checkboxes dela neste arquivo. Commits em inglês (Conventional Commits) terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

**Fora deste plano:** gateway, IA, push e OAuth reais; tela e endpoint de redefinir senha (`docs/backlog.md`); reembolso (o `refundDays` é só informativo, como no mock); Pix (o contrato aceita `method: 'pix'`, o web não tem tela).

## Decisões deste plano

Registradas aqui e no ADR 0004 (Task 13).

1. **`billing` é dono do consumo medido.** `ai_usages` (uma linha por uso concluído com sucesso) pertence ao `billing`, junto com `subscriptions`. `ai-tools` grava o consumo por `PlanUsage.consume` e lê a cota por `PlanUsage.snapshot`; `/plans` lê o mesmo `snapshot`. Assim `/ai/usage` e `/plans` saem da mesma função (spec 9.13) sem ciclo: `ai-tools` → `billing`; `billing` não depende de módulo nenhum.
2. **Período de uso:** grátis = mês corrente em SP (dia 1 00:00 até o dia 1 seguinte). Pago = aniversário da assinatura em SP a partir de `startedAt` (`addMonths` com o dia limitado ao fim do mês, sempre contado da âncora: 31/01 → 28/02 → 31/03). Assinar abre um período novo em `startedAt` (usos anteriores não contam); voltar ao grátis volta ao mês corrente (contam os usos do mês). `used` exibido é `min(used, limit)` em `/ai/usage` e `/plans`.
3. **Assinatura:** uma linha por assinatura em `subscriptions` (histórico); ativa = `endedAt` nulo. É paga enquanto ativa e não (`cancelAtPeriodEnd` e `renewsAt <= agora`): o cancelamento vence na hora exata mesmo que o job ainda não tenha rodado. Renovação vencida e não cancelada continua paga até o job cobrar. O preço gravado na assinatura é o de `PLAN_PRICE_CENTS` no momento de assinar.
4. **Gateway falso:** `FakePaymentGateway` recusa `cardLast4 === '0002'` e aprova o resto (Pix inclusive). A cobrança roda dentro da transação, com `lockFor(tx, 'billing:<userId>')`; com o gateway real isso vira cobrança com chave de idempotência (`subscribe:<userId>:<startedAt>`, `renew:<userId>:<renewsAt>`), já passada hoje. Recusa na renovação encerra a assinatura (`endedAt = at`).
5. **Currículo:** multipart com os campos do contrato (`file`, `text`, `github`, `linkedinFile`, `linkedinText`). PDF validado pelo tipo/extensão **e** pelos bytes `%PDF-`; acima de 5 MB → 413 `file_too_large`; não PDF → 415 `unsupported_file`; sem texto legível (PDF sem texto, corrompido ou texto com menos de 40 caracteres) → 422 `resume_unreadable`. O arquivo só existe em memória durante a requisição: nada é gravado em disco, banco ou log; `resume_analyses` guarda só nota e sugestões. O atalho do mock "nome com `erro`" não existe.
6. **Análise determinística:** `HeuristicResumeAnalyzer` pontua pelo texto (seções, números, extras) e devolve as sugestões `s-keywords`, `s-numbers`, `s-order` com títulos e textos do mock; `DurationInterviewEvaluator` usa a fórmula do mock (`min(96, 48 + respondidas×4 + equilibradas×4)`) sem a falha na primeira tentativa. Sucesso do currículo responde 201, como o mock.
7. **Entrevista:** perguntas por carreira em `interview_questions` (seed), as 5 primeiras por `position`. Começar não consome cota (só confere); concluir consome. Começar de novo apaga a sessão pendente anterior. `DELETE /ai/interviews/:id` apaga a sessão pendente do usuário e responde 204 sempre. Sem respostas → 422 `invalid_answers` (o mock respondia 502 `interview_failed`). Sessão concluída é o resultado salvo.
8. **Corrida na cota:** a análise roda fora da transação; antes, um `ensureAvailable` sem trava falha rápido; depois, `consume` trava `ai-quota:<userId>`, reconta e grava. Duas análises paralelas com 1 uso restante → uma 201 e uma 403 `ai_limit_reached`, sem resultado salvo para a perdedora.
9. **Avatar:** `PUT /profile/avatar` recebe JSON `{ image }` com data URL (contrato do web; o web já recorta para 320×320 JPEG). Validação: prefixo `data:image/(jpeg|png|webp);base64,`, até 600 000 caracteres, bytes batendo com o tipo declarado; senão 422 `invalid_avatar`. Objeto em `avatars/<userId>/<ulid>.<ext>` no bucket; `profiles.avatar_key` guarda a chave; o objeto antigo é apagado depois do commit. `avatarUrl = STORAGE_PUBLIC_URL + '/' + key`, com leitura anônima só no prefixo `avatars/`. Para os outros a URL só sai quando `profileVisible`; a chave tem ULID novo a cada envio, e quem já conhecia a URL antiga não perde o acesso a ela até a troca (aceito). `DELETE /account` apaga o avatar na hora.
10. **Avatar na comunidade:** o contrato do web não tinha foto em post, resposta, participante e mentor. Este plano acrescenta `avatarUrl: string | null` (sempre de `PublicIdentity`) em `author` de post e resposta, em `participants` de sala e em `mentor`, e o web passa a mostrar a foto quando não nula.
11. **Lembrete diário:** vai para quem tem `dailyReminder` ligado, `reminderTime` efetivo (o mesmo padrão de `PrismaNotificationPreferencesRepository.find`: preferência, senão onboarding, senão `19:30`) dentro da janela `[agora − 10 min, agora]` do dia SP (sem atravessar a meia-noite) e nenhum dia de estudo contado hoje. `kind: 'stage'`, `dedupeKey: daily-reminder:<dia>`.
12. **Streak em risco:** às 21:30 SP (janela de 10 min), para quem estudou ontem e ainda não hoje (é exatamente `atRisk`). `kind: 'streak'`, preferência `streakAtRisk`, `dedupeKey: streak-risk:<dia>`.
13. **Sala começando:** salas não canceladas com `startsAt` em `(agora, agora + 15 min]`, para cada lembrete (inclusive o do criador), exceto quem bloqueou o criador. `kind: 'room'`, preferência `studyRooms`, `actorId` = criador, `dedupeKey: room-starting:<roomId>`.
14. **Agendamento:** `croner` com `timezone: 'America/Sao_Paulo'` e `protect: true` (sem sobreposição). `JOBS_ENABLED` (padrão `true`) desliga o agendador; o app de teste roda com `false`. Expressões: renovação `*/5 * * * *`, lembrete diário `* * * * *`, streak `30-40 21 * * *`, sala `* * * * *`, expurgo `15 3 * * *`. Instância única (spec 7); fila fica para depois, atrás da mesma porta.
15. **Web por padrão na API:** `VITE_API_MOCK` passa a valer `false` quando ausente; `npm run dev:mock` liga o MSW, que `design:shoot`/`design:compare` usam. Refresh silencioso: um 401 de rota que não é de autenticação dispara um único `POST /auth/refresh` compartilhado entre as requisições em voo; deu certo, repete a original uma vez; falhou, segue para o `unauthorizedHandler`.
16. **Carreiras do conteúdo no web:** `careerIdSchema`, `postTagSchema` e `trailCareerSchema` viram `z.string().min(1)`; listas fixas (filtro e formulário de sala, formulário de trilha, tag do post) saem de `GET /onboarding/careers` (publicadas) mais `duvida`/`conquista` para tag; rótulos de carreira vêm do nome da carreira.
17. **Imagens do MinIO (desvio da Task 6):** `minio/minio` e `minio/mc` saíram do Docker Hub e do Quay (pull negado / sem manifest), então não há tag `RELEASE.*` para `mc`. O servidor usa `alpine/minio:RELEASE.2025-10-15T17-29-55Z` (tag fixa `RELEASE.*`, build da última release da comunidade, imagem roda como `minio` sem permissão em `/data`, daí `user: root` no compose e `withUser('root')` no Testcontainers) e o `minio-init` usa `bitnamilegacy/minio-client:2025.7.21` (mesma release do `mc` `RELEASE.2025-07-21T05-28-08Z`, tag fixa). Os testes de integração não usam o `mc`: o `test/minio.ts` cria o bucket `nortly-test` e a política de leitura anônima em `avatars/*` pelo SDK S3. `Avatars.replace` devolve também `key`, para o use-case apagar o objeto novo se o commit falhar.
18. **`Suggestion` em `interfaces/` e multipart antes da cota (desvio da Task 8):** o lint de camadas não deixa `interfaces/` nem `services/` importarem `domain/`, e `ResumeAnalyzer`, `ResumeAnalysisRepository` e `HeuristicResumeAnalyzer` usam `Suggestion`; por isso o tipo mora em `src/ai-tools/interfaces/suggestion.ts` (não em `domain/suggestion.ts`) e sai pelo `index.ts`. `usageView` e `analysisView` (`domain/`) recebem tipos estruturais, sem importar o `billing`. O controller lê o multipart (`readResumeUpload`) antes de o use-case conferir a cota: com a cota esgotada, um upload inválido responde 413/415/422 antes do 403. Multipart malformado (corpo truncado) responde 422 `invalid_body`. `UnpdfTextExtractor` importa o `unpdf` de forma estática (o `dist/` CommonJS carrega o `index.cjs` dele, conferido com `require` do `dist/`) e abre o documento com `verbosity: 0`, para o pdf.js não escrever avisos no console.
19. **`ReminderWindow` em `interfaces/` (desvio da Task 11):** o lint não deixa `interfaces/` nem `repositories/` importarem `domain/`; `ReminderWindow` é declarada em `interfaces/reminder-audience.repository.ts` e `domain/reminder-window.ts` mantém uma interface estrutural idêntica. Os use-cases retornam quantas mensagens ficaram elegíveis a push (`notify` não distingue gravada sem push da já existente), e não o total gravado.
20. **Verificação manual da Task 14 sem navegador:** o fluxo foi provado por curl contra a API (login da Ana, cookie `nortly_access` apagado → 401 `unauthenticated`; `POST /auth/refresh` com o refresh → 204; repetição → 200; sem cookies → 401 `refresh_token_missing`; senha errada → 401 `invalid_credentials`). Não foram verificados em navegador: um único `POST /api/auth/refresh` com várias queries em paralelo, o redirecionamento para `/entrar` sem laço e o `dev:mock` abrindo o MSW.
21. **Refresh silencioso da Task 14 (desvio da Decisão 15):** a exclusão não é pelo prefixo `/auth/`, e sim pelas rotas públicas exatas (`/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/password/*`, `/auth/oauth/*`, `/onboarding/register`); `GET /auth/me` e as demais rotas renovam a sessão, para o boot com access expirado e refresh válido não parecer deslogado. A trava de repetição única é uma chave própria da config do axios (`sessionRetried`), não um `WeakSet`, porque `Axios.request` mescla a config num objeto novo. O `unauthorizedHandler` roda uma vez por refresh que falha (dentro da promise compartilhada).
22. **Verificação manual da Task 15 sem navegador (e sem MinIO):** os schemas do web foram validados por script (Vite `ssrLoadModule`) contra a API real com o seed, num Postgres 17 avulso: `GET /onboarding/careers` (back-end, cloud, dados publicadas; front-end não), feed, detalhe de post, lista e detalhe de sala, `POST /community/rooms` em `dados`, `POST /community/posts` com `duvida` e `back-end`, `GET /community/mentors`, `GET /community/people/:id`, `GET /mentorship/trail` da Carla. Com `showLevelStreak` desligado (`PATCH /profile/privacy`) a mentora vem com `level` e `streakDays` nulos e com `showCareer` desligado também com `careerId` nulo; ambos passam no schema. Não verificados: o comportamento visual em navegador (filtro de salas, pílulas, perfil sem nível e streak) e foto real (`avatarUrl` não nulo), porque o `PUT /profile/avatar` precisa do MinIO e o seed não grava foto; só `avatarUrl: null` foi parseado. A escolha de `duvida` com `?` e da carreira do summary no `tagFor` foi conferida só por tipos, e o corpo com `duvida` e `back-end` foi aceito pela API.
23. **Task 16 sem captura de tela:** `npm run check` do web ficou verde e `grep -rn prototype src` não acha nada, mas `npm run design:shoot trilha-de-mentor` não rodou: não há Chromium do Playwright em `~/Library/Caches/ms-playwright` nem `CHROME_PATH`. O passo do `design-prepare` (gravar `verified` em `nortly-mock:mentorship-v1` para `user-ana` antes de abrir `/mentoria/trilha`) foi conferido só por tipos e lint. `TrailOutcome` saiu junto com o protótipo (nada mais o usava). O rótulo `identity.partial` virou "Perfil público", porque com tudo ligado (novo padrão) "visível em parte" ficaria falso; `identity.private` (tudo desligado) e `community.person.private` ficam. Os textos de privacidade do perfil, do onboarding, do ranking e do shell passaram a dizer que o perfil começa público, como o padrão `true` do schema Prisma.
24. **Verificação ponta a ponta da Task 17 (fecha as Decisões 20, 22 e 23):** feita em navegador real (Chrome do sistema por `playwright-core`), com a API em `127.0.0.1:3333` (`LOG_LEVEL=info`, jobs ligados) e Postgres e MinIO num `docker compose -p nortly-plan4-e2e` em portas livres (55432, 59000), porque a 5432 é de outro checkout. O web rodou na 5181 (a 5180 já estava ocupada por outro `vite` do usuário) com o mesmo proxy `/api`. Percorridos pela interface: onboarding e cadastro de conta nova por e-mail; trilha (abrir, reprovar, refazer, aprovar até fechar a etapa e cair na seguinte) como Ana e como conta nova; post, resposta, "ajudou", bloqueio pelo perfil da pessoa, lembrete de sala agendada, entrar e sair de sala ao vivo; pedido de selo de mentor e trilha de mentor, com as decisões do admin por `POST /admin/mentorships/:userId/decision` e `POST /admin/mentor-trails/:trailId/decision`; currículo em PDF e em texto, limite grátis, recusa com `0002`, assinatura com `4242`, cancelar e reativar, entrevista completa com microfone falso do Chrome; avatar no MinIO, a foto aparecendo para outra conta no feed, privacidade, preferências de notificação e exclusão da conta (o objeto do avatar some do bucket). Refresh silencioso: com o `nortly_access` apagado, uma navegação com duas queries em paralelo gerou um único `POST /api/auth/refresh`; sem os dois cookies, a carga direta vai para `/entrar` e a navegação dentro do app vai para `/sessao-expirada` (o `unauthorizedHandler` distingue sessão que existia), sem laço: são dois `POST /api/auth/refresh` com 401 no total, porque a página de destino (ou o álbum invalidado pela troca de rota) refaz uma query. O cookie de refresh sai com `Path=/api/auth` pelo proxy. `dev:mock` registra o `mockServiceWorker.js` (o `worker.start` é `quiet`, por isso não há linha `[MSW]` no console); o `dev` normal não registra service worker. Nenhuma tela de erro por schema, nenhum 500 no log da API (1.111 respostas: 200, 201, 204, 401, 402, 404, 409). Os scripts de captura (`design:shoot`, `shoot-route`) passaram a marcar os tours como vistos e fechar as figurinhas novas com Escape, porque o overlay cobria toda captura autenticada e travava o `design-prepare` da trilha de mentor; com isso `npm run design:shoot trilha-de-mentor` em `dev:mock` gera a captura (Task 16, Step 3). Ficaram de fora: o aviso `DeprecationWarning: Calling client.query() when the client is already executing a query` do `pg` (vem dos `Promise.all` sobre o mesmo `Tx` em vários helpers e use-cases; não quebra hoje, quebra no `pg@9`, item no `docs/backlog.md`), e as perguntas de produto do relatório da Task 17 (`/trilha/concluida` com trilha incompleta mostra "Sem conexão"; textos do web que prometem notificação de mentoria, perfil de não mentor "privado" e conversas "sem nome" depois da exclusão, enquanto a API esconde os posts).

## Review Focus

1. **Cota de IA furada:** duas análises de currículo em paralelo com 1 uso restante; assinar no meio do mês depois de gastar o uso grátis; cancelar e passar do `renewsAt` sem o job rodar; limpar resultados salvos. Esperado: uma 201 e uma 403; o pago começa zerado; o vencido volta a `free` com os usos do mês; limpar resultado não devolve cota. Testes nas Tasks 4 e 8.
2. **Push além de 2 por dia:** respostas em paralelo e jobs no mesmo minuto para a mesma pessoa. Esperado: no máximo 2 `pushed_at` no dia SP. Testes nas Tasks 1 e 11.
3. **Currículo vazando:** arquivo com `erro` no nome, PDF de 5 MB + 1 byte, `.pdf` que não é PDF, PDF sem texto. Esperado: análise normal, 413, 415, 422 `resume_unreadable`; nenhuma tabela guarda o arquivo ou o texto extraído. Testes na Task 8.
4. **Avatar onde não devia:** pessoa com foto desliga `showAvatar` ou exclui a conta. Esperado: ninguém mais recebe `avatarUrl` dela (varredura de privacidade com foto real) e, na exclusão, o objeto some do bucket. Testes nas Tasks 6 e 7.
5. **Job duplicado ou atrasado:** a mesma rotina roda duas vezes no mesmo minuto, ou com a janela sobreposta; a renovação roda duas vezes. Esperado: uma notificação por dia/sala, uma renovação por período. Testes nas Tasks 5 e 11.

---

### Task 1: Índices de FK e travas por usuário

**Files:**

- Create: `src/database/advisory-lock.ts`; Test: `src/database/advisory-lock.int.test.ts`
- Modify: `prisma/schema.prisma` (`@@index` nas FKs apontadas pela varredura); migração `fk_indexes`
- Modify: `src/database/schema.int.test.ts` (varredura de FK sem índice)
- Modify: `src/notifications/notifier.ts` (+ `notifier.test.ts`)
- Modify: `src/mentorship/use-cases/submit-mentor-trail.use-case.ts` (+ teste)
- Test: `src/notifications/notifications.int.test.ts`, `src/mentorship/mentorship.int.test.ts`

**Interfaces:**

- Produces: `lockFor(tx: Tx, key: string): Promise<void>` em `src/database/advisory-lock.ts`, implementado com `tx.$executeRaw` de `select pg_advisory_xact_lock(hashtextextended(${key}, 0))` (trava até o fim da transação).
- Chaves usadas neste plano: `push:<userId>`, `mentor-trail:<userId>`, `billing:<userId>`, `ai-quota:<userId>`.

- [x] **Step 1: Teste de varredura em `schema.int.test.ts`**

```ts
it('indexes every foreign key column', async () => {
  const missing = await tx.$queryRaw<{ table: string; column: string }[]>`
    select c.conrelid::regclass::text as table, a.attname as column
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f'
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
    order by 1, 2`;
  expect(missing).toEqual([]);
});
```

- [x] **Step 2: Rodar `npm run test:int -- src/database/schema`** — Expected: FAIL listando ao menos `notifications.actor_id`, `blocks.blocked_id`, `post_likes.user_id`, `reply_likes.user_id`, `room_reminders.user_id`, `room_visits.user_id`, `study_rooms.creator_id`.
- [x] **Step 3: `@@index([...])` para cada coluna listada (as sete acima e qualquer outra que a varredura apontar), migração `fk_indexes`, `npm run db:generate`** — Expected: PASS.
- [x] **Step 4: `advisory-lock.int.test.ts`** — duas transações com `lockFor(tx, 'k')`: a segunda só passa da trava depois do commit da primeira (registrar a ordem num array; a primeira espera um `Promise` que o teste resolve). Chaves diferentes não se bloqueiam.
- [x] **Step 5: Testes unitários** — `NotificationRepository` ganha `lockPushQuota(tx: Tx, userId: string): Promise<void>` (no Prisma, `lockFor(tx, 'push:<userId>')`) e `MentorTrailRepository` ganha `lockMentor(tx: Tx, mentorId: string): Promise<void>` (`mentor-trail:<mentorId>`). Os fakes registram a ordem das chamadas: `Notifier.notify` → `['insertIfAbsent', 'lockPushQuota', 'countPushedBetween', 'markPushed']`; `SubmitMentorTrailUseCase` chama `lockMentor` antes de `latestOf`.
- [x] **Step 6: Implementar** — Expected: unitários PASS.
- [x] **Step 7: Integração**
  - `notifications.int.test.ts`: Ana tem um post e já recebeu 1 push hoje (uma resposta prévia); duas pessoas respondem em paralelo (`Promise.all`) → `count(*) where user_id = ana and pushed_at >= início do dia SP` é 2, e as duas notificações existem no centro.
  - `mentorship.int.test.ts`: mentora verificada envia duas trilhas em paralelo → um sucesso e um 409 `trail_in_review`; uma só linha `review` em `mentor_trails`.
- [x] **Step 8: Rodar `npm run check`** — Expected: verde.
- [x] **Step 9: Commit** — `fix: index foreign keys and lock per user before counting push quota and trails in review`

---

### Task 2: Sessão recusa conta fechada e `passwordChangedAt` pelo relógio

**Files:**

- Modify: `src/auth/use-cases/refresh-session.use-case.ts` (+ teste), `src/auth/session-issuer.ts` (+ teste)
- Modify: `src/auth/interfaces/user.repository.ts` (`NewUser.passwordChangedAt`), `src/auth/repositories/prisma-user.repository.ts`, `test/fakes/user-repository.ts`
- Modify: chamadores de `users.create` com senha: `src/onboarding/use-cases/register.use-case.ts` (+ teste), `src/database/seed-competitors.ts`, `src/database/seed-users.ts` (se criar com senha), `test/session.ts`
- Modify: `docs/backlog.md` (item "Redefinir senha na API" passa a dizer que grava `passwordChangedAt` pelo `Clock`)
- Test: `src/auth/auth.int.test.ts`

**Interfaces:**

- Produces: `NewUser` ganha `passwordChangedAt?: Date | null`; `PrismaUserRepository.create` grava `user.passwordChangedAt ?? null` (sem `new Date()`). `SessionIssuer` recebe `USER_REPOSITORY` e, em `issue`, lança `UnauthorizedError('unauthenticated', 'Authentication required')` se `users.isOpen` for `false`. `RefreshSessionUseCase.issue` trata conta fechada como `invalid` e revoga a família antes.

- [x] **Step 1: Testes unitários** — `SessionIssuer.issue` para usuário fechado no fake → `UnauthorizedError` e nenhum refresh token criado; `RefreshSessionUseCase` com token válido de usuário fechado → `refresh_token_invalid` e a família revogada no fake; `RegisterUseCase` com senha e `FakeClock` em `2026-10-21T12:00:00Z` → o fake de usuário recebe `passwordChangedAt` igual a esse instante.
- [x] **Step 2: Rodar `npm test -- src/auth src/onboarding`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 3: Integração em `auth.int.test.ts`** — usuário loga, `markClosed(testApp, id)` (só grava `closed_at`, sem revogar tokens) → `POST /auth/refresh` com o cookie antigo → 401 `refresh_token_invalid`, e de novo → 401 (família revogada).
- [x] **Step 4: Rodar `npm run check`** — Expected: verde.
- [x] **Step 5: Commit** — `fix: refuse sessions for closed accounts and stamp password changes from the clock`

---

### Task 3: `MentorViews` sem N+1

**Files:**

- Modify: `src/community/mentor-views.ts` (+ `mentor-views.test.ts`)
- Modify: `src/profile/profiles.ts`, `src/profile/interfaces/profile.repository.ts`, `src/profile/repositories/prisma-profile.repository.ts`, `test/fakes/profile-repository.ts`
- Modify: `src/progress/xp-ledger.ts`, `src/progress/study-days.ts`, as interfaces e repositórios Prisma de `xp-event` e `study-activity`, e os fakes correspondentes em `test/fakes/`
- Modify: `src/progress/index.ts`, `src/profile/index.ts` (se algum tipo novo sair)

**Interfaces:**

- Produces:

```ts
Profiles.findMany(tx: Tx, userIds: readonly string[]): Promise<Map<string, ProfileRecord>>;
XpLedger.totalsFor(tx: Tx, userIds: readonly string[], at: Date): Promise<Map<string, XpTotals>>;
StudyDays.streaksFor(tx: Tx, userIds: readonly string[], at: Date): Promise<Map<string, StreakView>>;
```

- Cada um faz uma consulta para a lista inteira (repositórios ganham a versão em lote: `ProfileRepository.findMany`, uma soma agrupada por usuário em `xp_events` para total e semana, `StudyActivityRepository.countsByDayFor(tx, userIds): Promise<Map<string, Map<string, number>>>`). Usuário sem linha recebe o mesmo padrão da versão unitária. As versões unitárias passam a delegar para as em lote.
- `MentorViews.build` chama os três uma vez e não chama mais `Profiles.find`, `XpLedger.totals` nem `StudyDays.streak` por mentor.

- [x] **Step 1: Teste unitário** — `MentorViews.list` com 4 mentores: os fakes contam chamadas; `findMany`, `totalsFor`, `streaksFor` chamados 1 vez cada, `find`/`totals`/`streak` 0 vezes; as views continuam iguais às de antes (mesmo teste de privacidade de `mentor-views.test.ts`).
- [x] **Step 2: Rodar `npm test -- src/community src/profile src/progress`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 3: Rodar `npm run check`** (as integrações de mentores e a varredura de privacidade cobrem o formato) — Expected: verde.
- [x] **Step 4: Commit** — `perf: batch mentor profile, xp and streak reads`

---

### Task 4: Billing: assinatura, período e consumo (`billing`, troca do `PlanTierReader`)

**Files:**

- Modify: `prisma/schema.prisma` (enums `SubscriptionMethod`, `AiTool`; modelos `Subscription`, `AiUsage`); migração `billing`
- Modify: `src/common/sao-paulo-time.ts` (`addMonths`, `startOfMonth`) (+ teste)
- Modify: `src/config/product-rules.ts` (valores das Global Constraints), `src/config/env.ts` (`PLAN_PRICE_CENTS`) (+ `env.test.ts`), `.env.example`
- Create em `src/billing/`: `billing.module.ts`, `index.ts`, `plan-tiers.ts` (+ teste), `plan-usage.ts` (+ teste)
- `domain/usage-period.ts` (+ teste), `domain/subscription-state.ts` (+ teste)
- `interfaces/subscription.repository.ts`, `interfaces/ai-usage.repository.ts`
- `repositories/prisma-subscription.repository.ts`, `repositories/prisma-ai-usage.repository.ts`
- Create: `test/fakes/subscription-repository.ts`, `test/fakes/ai-usage-repository.ts`, `test/billing-setup.ts`, `test/billing.ts` (`insertSubscription(testApp, userId, overrides?: Partial<SubscriptionRecord>): Promise<void>`, grava direto uma assinatura ativa de `4242` começando agora)
- Modify: `src/auth/auth.module.ts` (importa `BillingModule`; `{ provide: PLAN_TIER_READER, useExisting: PlanTiers }`); Delete: `src/auth/services/free-plan-tier-reader.ts`
- Modify: `src/app.module.ts` (`BillingModule`)
- Test: `src/billing/plan-tiers.int.test.ts`

**Interfaces:**

- Produces (`src/billing/index.ts`):

```ts
export type PlanTier = 'free' | 'paid';
export type SubscriptionMethod = 'card' | 'pix';
export type AiTool = 'resume' | 'interview';
export interface SubscriptionRecord {
  id: string;
  userId: string;
  method: SubscriptionMethod;
  cardLast4: string | null;
  priceCents: number;
  startedAt: Date;
  renewsAt: Date;
  cancelAtPeriodEnd: boolean;
  endedAt: Date | null;
}
export interface SubscriptionRepository {
  findActive(tx: Tx, userId: string): Promise<SubscriptionRecord | null>;
  create(
    tx: Tx,
    record: Omit<SubscriptionRecord, 'cancelAtPeriodEnd' | 'endedAt'>,
  ): Promise<SubscriptionRecord>;
  setCancelAtPeriodEnd(tx: Tx, id: string, value: boolean): Promise<SubscriptionRecord>;
  listDue(tx: Tx, at: Date): Promise<SubscriptionRecord[]>;
  renew(tx: Tx, id: string, from: Date, to: Date): Promise<boolean>;
  end(tx: Tx, id: string, at: Date): Promise<void>;
  lockUser(tx: Tx, userId: string): Promise<void>;
}
export interface AiUsageRepository {
  record(
    tx: Tx,
    usage: { id: string; userId: string; tool: AiTool; occurredAt: Date },
  ): Promise<void>;
  countBetween(tx: Tx, userId: string, start: Date, end: Date): Promise<Record<AiTool, number>>;
  usedTools(tx: Tx, userId: string): Promise<Record<AiTool, boolean>>;
  lockQuota(tx: Tx, userId: string): Promise<void>;
}
export interface UsagePeriod {
  start: Date;
  end: Date;
}
export interface PlanSnapshot {
  tier: PlanTier;
  limit: number;
  period: UsagePeriod;
  used: Record<AiTool, number>;
  subscription: SubscriptionRecord | null;
}
export class PlanTiers {
  tierOf(tx: Tx, userId: string): Promise<PlanTier>;
}
export class PlanUsage {
  snapshot(tx: Tx, userId: string, at: Date): Promise<PlanSnapshot>;
  ensureAvailable(tx: Tx, userId: string, tool: AiTool, at: Date): Promise<void>;
  consume(tx: Tx, userId: string, tool: AiTool, at: Date): Promise<void>;
  usedTools(tx: Tx, userId: string): Promise<Record<AiTool, boolean>>;
}
export { usagePeriod, isPaid };
export { BillingModule, SUBSCRIPTION_REPOSITORY, AI_USAGE_REPOSITORY };
```

- `addMonths(at: Date, months: number): Date` em `sao-paulo-time.ts`: pega dia e hora de parede em SP, soma meses limitando o dia ao último do mês de destino e converte de volta com `atDayTime`. `startOfMonth(at: Date): Date` = `startOfDay` do dia 1 do mês SP de `at`.
- `usagePeriod(at: Date, paidSince: Date | null): UsagePeriod` (Decisão 2): grátis → `[startOfMonth(at), startOfMonth do mês seguinte)`; pago → maior `k ≥ 0` com `addMonths(paidSince, k) <= at`, período `[addMonths(paidSince, k), addMonths(paidSince, k + 1))`.
- `isPaid(subscription: Pick<SubscriptionRecord, 'endedAt' | 'cancelAtPeriodEnd' | 'renewsAt'> | null, at: Date): boolean` (Decisão 3).
- `PlanUsage.snapshot`: `findActive` → `isPaid` → `limit` = `aiPaidMonthlyLimit` ou `aiFreeMonthlyLimit` → `usagePeriod(at, paid ? startedAt : null)` → `countBetween`. `ensureAvailable` lança `ForbiddenError('ai_limit_reached', 'Monthly AI limit reached')` se `used[tool] >= limit`. `consume` chama `lockQuota` (`lockFor(tx, 'ai-quota:<userId>')`), refaz o `snapshot`, lança o mesmo erro ou grava a linha. `PlanTiers` (com `CLOCK`) devolve `isPaid(...) ? 'paid' : 'free'`.
- `lockUser` = `lockFor(tx, 'billing:<userId>')`.

Modelos:

| Modelo                           | Campos                                                                                                                                                                                                                                                               |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Subscription` (`subscriptions`) | `id` (ULID), `userId` (FK cascade, `@@index([userId, endedAt])`), `method SubscriptionMethod`, `cardLast4 String?`, `priceCents Int`, `startedAt`, `renewsAt`, `cancelAtPeriodEnd Boolean @default(false)`, `endedAt DateTime?`, `createdAt`; datas `Timestamptz(3)` |
| `AiUsage` (`ai_usages`)          | `id` (ULID), `userId` (FK cascade), `tool AiTool`, `occurredAt Timestamptz(3)`; `@@index([userId, tool, occurredAt])`                                                                                                                                                |

- [x] **Step 1: Testes de domínio e de tempo**

```ts
expect(addMonths(new Date('2026-01-31T18:00:00Z'), 1).toISOString()).toBe(
  '2026-02-28T18:00:00.000Z',
);
expect(addMonths(new Date('2026-01-31T18:00:00Z'), 2).toISOString()).toBe(
  '2026-03-31T18:00:00.000Z',
);
expect(usagePeriod(new Date('2026-10-21T15:00:00Z'), null)).toEqual({
  start: new Date('2026-10-01T03:00:00Z'),
  end: new Date('2026-11-01T03:00:00Z'),
});
const since = new Date('2026-09-10T13:00:00Z');
expect(usagePeriod(new Date('2026-10-21T15:00:00Z'), since)).toEqual({
  start: new Date('2026-10-10T13:00:00Z'),
  end: new Date('2026-11-10T13:00:00Z'),
});
expect(usagePeriod(since, since).start).toEqual(since);
const active = {
  endedAt: null,
  cancelAtPeriodEnd: true,
  renewsAt: new Date('2026-11-10T13:00:00Z'),
};
expect(isPaid(active, new Date('2026-11-10T12:59:59Z'))).toBe(true);
expect(isPaid(active, new Date('2026-11-10T13:00:00Z'))).toBe(false);
expect(isPaid({ ...active, cancelAtPeriodEnd: false }, new Date('2026-12-01T00:00:00Z'))).toBe(
  true,
);
```

- [x] **Step 2: Testes de `PlanUsage` com fakes (`test/billing-setup.ts` monta `billingKit()`)**
  - grátis com 1 uso de currículo no mês → `ensureAvailable(..., 'resume')` lança `ai_limit_reached`; `'interview'` passa.
  - uso no dia 5 e assinatura no dia 10 → `snapshot` no dia 12 com `tier: 'paid'`, `limit: 10`, `used.resume: 0`.
  - assinatura cancelada com `renewsAt` no dia 9 e uso pago no dia 3 → `snapshot` no dia 9 + 1 min com `tier: 'free'`, `used.resume` contando o uso do dia 3.
  - `consume` chama `lockQuota` antes de `countBetween` (ordem registrada no fake).
- [x] **Step 3: Rodar `npm test -- src/billing src/common`** — Expected: FAIL (módulo inexistente).
- [x] **Step 4: Modelos, migração `billing` (+ `db:generate`), `productRules`, env, domínio, repositórios e helpers** — Expected: PASS.
- [x] **Step 5: `BillingModule`** (provê os repositórios, `CLOCK`, `PlanTiers`, `PlanUsage`; exporta `PlanTiers`, `PlanUsage` e os dois tokens); `AuthModule` importa `BillingModule` e liga `PLAN_TIER_READER` por `useExisting: PlanTiers`; apagar `FreePlanTierReader`.
- [x] **Step 6: `plan-tiers.int.test.ts`** — usuário com assinatura ativa inserida direto (`insertSubscription`) → `GET /auth/me` com `plan: 'paid'`, `GET /profile` com `plan: 'paid'`, `GET /me/summary` com `plan: { tier: 'paid', aiMonthlyLimit: 10 }`; assinatura com `cancelAtPeriodEnd: true` e `renewsAt` no passado → `'free'` e `aiMonthlyLimit: 1` nos três.
- [x] **Step 7: Rodar `npm run check`** — Expected: verde.
- [x] **Step 8: Commit** — `feat: add subscriptions, usage periods and metered ai usage behind the plan tier reader`

---

### Task 5: Billing: endpoints de plano, gateway falso e renovação

**Files:**

- Modify: `src/common/app-error.ts` (`PaymentRequiredError` 402) (+ teste)
- Create em `src/billing/`: `interfaces/payment-gateway.ts`, `services/fake-payment-gateway.ts` (+ teste), `dtos/plan.dto.ts`, `domain/plan-overview.ts` (+ teste)
- `use-cases/`: `get-plan`, `subscribe`, `cancel-subscription`, `resume-subscription`, `renew-subscriptions` (+ testes)
- `controllers/plan.controller.ts`
- Create: `test/fakes/payment-gateway.ts`
- Test: `src/billing/billing.int.test.ts`

**Interfaces:**

- Consumes: `PlanUsage`, `SubscriptionRepository`, `usagePeriod`, `isPaid`, `addMonths` (Task 4).
- Produces:

```ts
export type ChargeResult = { status: 'approved'; chargeId: string } | { status: 'refused' };
export interface PaymentGateway {
  charge(input: {
    userId: string;
    amountCents: number;
    method: SubscriptionMethod;
    cardLast4: string | null;
    idempotencyKey: string;
  }): Promise<ChargeResult>;
}
export const PAYMENT_GATEWAY: unique symbol;
export class RenewSubscriptionsUseCase {
  execute(at: Date): Promise<{ renewed: number; ended: number }>;
}
```

- `planOverview(snapshot: PlanSnapshot, priceCents: number): PlanOverview` em `domain/plan-overview.ts` monta o `planOverviewSchema` do web: `priceCents` do env, `refundDays: 7`, `limits: { free: 1, paid: 10 }`, `subscription.tier`, `status` = `'none'` se não pago, `'canceling'` se `cancelAtPeriodEnd`, senão `'active'`; `renewsAt` ISO, `method` e `cardLast4` só quando pago; `usage.<tool> = { used: min(used, limit), limit }`.
- `RenewSubscriptionsUseCase` (exportado no `index.ts`): para cada `listDue(at)`, numa transação própria com `lockUser`: cancelada → `end(id, renewsAt)`; senão cobra (`idempotencyKey: renew:<userId>:<renewsAt ISO>`) → aprovada: `renew(id, renewsAt, addMonths(startedAt, k + 1))` com o `k` do período que vence (condicional `where renewsAt = from`; `false` não conta); recusada: `end(id, at)`. Uma renovação por chamada e por assinatura; atraso de vários períodos se resolve nas chamadas seguintes.

Endpoints (respostas: `W/src/features/plan/schemas/plan.schema.ts`):

| Rota                   | Corpo                                                    | Sucesso                  | Erros                                                                  |
| ---------------------- | -------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------- |
| `GET /plans`           | —                                                        | 200 `planOverviewSchema` | 401                                                                    |
| `POST /subscription`   | `{ method: 'card' \| 'pix', cardLast4: string \| null }` | 201 `planOverviewSchema` | 422 `invalid_payment`, 409 `already_subscribed`, 402 `payment_refused` |
| `DELETE /subscription` | —                                                        | 200 `planOverviewSchema` | 409 `not_subscribed`                                                   |
| `PATCH /subscription`  | `{ cancelAtPeriodEnd: false }`                           | 200 `planOverviewSchema` | 409 `not_subscribed`, 422 `invalid_body`                               |

- Corpo do `POST`: `card` exige `cardLast4` com `/^\d{4}$/`; `pix` exige a chave `cardLast4` presente (valor ignorado, gravado `null`); senão 422 `invalid_payment` (`ZodValidationPipe` com esse código). `SubscribeUseCase`: transação com `lockUser`; pago → 409; cobra `priceCents` do env (`idempotencyKey: subscribe:<userId>:<at ISO>`); recusada → `PaymentRequiredError('payment_refused', 'Payment refused')` sem gravar; aprovada → `create` com `startedAt = at`, `renewsAt = addMonths(at, 1)`.
- `DELETE` só marca `cancelAtPeriodEnd: true` (o período segue até `renewsAt`); `PATCH` desmarca. Ambos com `lockUser`; sem assinatura paga → 409 `not_subscribed`.

- [x] **Step 1: Testes unitários**
  - `FakePaymentGateway`: `'0002'` → `refused`; `'4242'` e `pix` → `approved`.
  - `SubscribeUseCase` com gateway que recusa → `payment_refused` e o fake de assinatura vazio; já pago → `already_subscribed` sem chamar o gateway.
  - `RenewSubscriptionsUseCase` com `FakeClock`: ativa vencida → `renewsAt` avança um mês e `{ renewed: 1, ended: 0 }`; chamada de novo no mesmo instante → `{ renewed: 0, ended: 0 }`; cancelada vencida → `endedAt = renewsAt`; gateway recusando → `endedAt = at`.
  - `planOverview` para pago cancelando → `status: 'canceling'` e `renewsAt` igual ao fim do período.
- [x] **Step 2: Rodar `npm test -- src/billing`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 3: `billing.int.test.ts`**

```ts
it('subscribes, cancels at period end and undoes the cancel', async () => {
  const { agent } = await onboardedAgent(testApp);
  const free = planOverviewSchema.parse((await agent.get('/plans').expect(200)).body);
  expect(free).toMatchObject({
    priceCents: 1990,
    refundDays: 7,
    limits: { free: 1, paid: 10 },
    subscription: { tier: 'free', status: 'none', renewsAt: null, method: null, cardLast4: null },
    usage: { resume: { used: 0, limit: 1 }, interview: { used: 0, limit: 1 } },
  });
  const paid = planOverviewSchema.parse(
    (await agent.post('/subscription').send({ method: 'card', cardLast4: '4242' }).expect(201))
      .body,
  );
  expect(paid.subscription).toMatchObject({ tier: 'paid', status: 'active', cardLast4: '4242' });
  const canceling = planOverviewSchema.parse(
    (await agent.delete('/subscription').expect(200)).body,
  );
  expect(canceling.subscription).toMatchObject({
    status: 'canceling',
    renewsAt: paid.subscription.renewsAt,
  });
  const resumed = planOverviewSchema.parse(
    (await agent.patch('/subscription').send({ cancelAtPeriodEnd: false }).expect(200)).body,
  );
  expect(resumed.subscription.status).toBe('active');
});
```

E ainda: cartão `'0002'` → 402 `payment_refused` e `GET /plans` continua `free`; segunda assinatura → 409 `already_subscribed`; `{ method: 'card', cardLast4: '42' }` e `{ method: 'pix' }` → 422 `invalid_payment`; `DELETE`/`PATCH` no grátis → 409 `not_subscribed`; `PATCH` com `{ cancelAtPeriodEnd: true }` → 422 `invalid_body`; `PLAN_PRICE_CENTS=2990` em `createTestApp({ env })` → `priceCents: 2990`; `RenewSubscriptionsUseCase` do container com `renewsAt` recuado por `update` para ontem e `execute(new Date())` → `renewsAt` um mês à frente; rodar duas vezes → avança uma vez só; assinatura cancelada vencida → depois do `execute`, `GET /plans` com `status: 'none'` e linha com `ended_at`.

- [x] **Step 4: Dtos, controller (`@Controller()` com `GET plans`, `POST/DELETE/PATCH subscription`), `PAYMENT_GATEWAY` com `FakePaymentGateway` no `BillingModule`; `RenewSubscriptionsUseCase` exportado.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add plan page, fake payment gateway, cancel at period end and renewals`

---

### Task 6: Storage (MinIO) e avatar

**Files:**

- Modify: `docker-compose.yml` (portas configuráveis `${POSTGRES_PORT:-5432}:5432`; serviços `minio` em `${MINIO_PORT:-9000}`/`${MINIO_CONSOLE_PORT:-9001}` e `minio-init` com `minio/mc` criando o bucket `nortly` e `mc anonymous set download local/nortly/avatars`; imagens com tag `RELEASE.*` fixa)
- Modify: `src/config/env.ts` (+ teste), `.env.example`: `S3_ENDPOINT` (padrão `http://127.0.0.1:9000`), `S3_REGION` (`us-east-1`), `S3_BUCKET` (`nortly`), `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (obrigatórias), `S3_FORCE_PATH_STYLE` (`true`), `STORAGE_PUBLIC_URL` (padrão `http://127.0.0.1:9000/nortly`)
- Create em `src/storage/`: `storage.module.ts`, `index.ts`, `interfaces/object-storage.ts`, `services/s3-object-storage.ts`
- Create: `test/minio.ts` (`startMinio()`), Modify: `test/global-setup.ts` (sobe o MinIO, cria o bucket `nortly-test` com a política de leitura anônima em `avatars/*`, `provide('TEST_S3_ENDPOINT', ...)`), `test/app.ts` (env S3 do container e `JOBS_ENABLED: 'false'`, que a Task 12 passa a ler)
- Modify: `prisma/schema.prisma` (`Profile.avatarKey String? @map("avatar_key")`); migração `avatar`
- Create em `src/profile/`: `avatars.ts` (+ teste), `domain/avatar-image.ts` (+ teste), `use-cases/set-avatar`, `use-cases/remove-avatar` (+ testes); Modify: `profile.repository.ts` e Prisma (`findAvatarKey`, `saveAvatarKey`), `dtos/profile.dto.ts` (`avatarBodySchema`, `avatarSchema`), `controllers/profile.controller.ts`, `profile.module.ts` (importa `StorageModule`), `index.ts` (exporta `Avatars`)
- Modify: `src/account/use-cases/delete-account.use-case.ts` (+ teste) (apaga o avatar)
- Create: `test/fakes/object-storage.ts`; `test/avatar.ts` (`jpegDataUrl()`: data URL de um JPEG mínimo válido, gerado de bytes fixos)
- Test: `src/storage/s3-object-storage.int.test.ts`, `src/profile/avatar.int.test.ts`
- Modify: `src/app.module.ts` (`StorageModule`)

**Interfaces:**

- Produces (`src/storage/index.ts`):

```ts
export interface ObjectStorage {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  remove(key: string): Promise<void>;
  publicUrl(key: string): string;
}
export const OBJECT_STORAGE: unique symbol;
export { StorageModule };
```

- `S3ObjectStorage` usa `@aws-sdk/client-s3` (`PutObjectCommand`, `DeleteObjectCommand`) com `forcePathStyle` do env; `publicUrl` = `${STORAGE_PUBLIC_URL}/${key}` sem barra dupla.
- Produces (`src/profile/index.ts`):

```ts
export type AvatarImage = {
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  bytes: Buffer;
  extension: 'jpg' | 'png' | 'webp';
};
export function parseAvatarDataUrl(value: string): AvatarImage | null;
export class Avatars {
  urlOf(key: string | null): string | null;
  ownUrl(tx: Tx, userId: string): Promise<string | null>;
  replace(
    tx: Tx,
    userId: string,
    image: AvatarImage,
    at: Date,
  ): Promise<{ url: string; previousKey: string | null }>;
  detach(tx: Tx, userId: string): Promise<string | null>;
  discard(key: string | null): Promise<void>;
}
```

- `parseAvatarDataUrl` (domínio, Decisão 9): prefixo `/^data:image\/(jpeg|png|webp);base64,/`, comprimento ≤ `avatarMaxDataUrlLength`, base64 válido, assinatura de bytes (`FF D8 FF`, `89 50 4E 47`, `RIFF....WEBP`) batendo com o tipo; senão `null`.
- `Avatars.replace` grava o objeto em `avatars/<userId>/<newId()>.<ext>` antes de salvar a chave; `discard` engole e loga erro em `warn`. `SetAvatarUseCase.execute(userId, image: string): Promise<{ avatarUrl: string }>`: `null` do parse → `UnprocessableError('invalid_avatar', 'Invalid image')`; depois do commit, `discard(previousKey)`; se a transação falhar, `discard` da chave nova. `RemoveAvatarUseCase` → `{ avatarUrl: null }` e `discard` depois do commit. `DeleteAccountUseCase` chama `Avatars.detach` na transação e `discard` depois.

Endpoints (respostas: `avatarSchema` de `W/src/features/profile/schemas/profile.schema.ts`):

| Rota                     | Corpo               | Sucesso                     | Erros                |
| ------------------------ | ------------------- | --------------------------- | -------------------- |
| `PUT /profile/avatar`    | `{ image: string }` | 200 `{ avatarUrl: string }` | 422 `invalid_avatar` |
| `DELETE /profile/avatar` | —                   | 200 `{ avatarUrl: null }`   | 401                  |

- [x] **Step 1: Testes unitários** — `parseAvatarDataUrl`: JPEG válido → `{ contentType: 'image/jpeg', extension: 'jpg' }`; prefixo `image/gif` → `null`; PNG declarado como `jpeg` → `null`; 600 001 caracteres → `null`. `SetAvatarUseCase` com `FakeObjectStorage`: segundo envio apaga a chave anterior depois do commit; `DeleteAccountUseCase` remove o objeto do fake.
- [x] **Step 2: Rodar `npm test -- src/profile src/account`** — Expected: FAIL. Implementar domínio, `Avatars`, use-cases, migração `avatar` (+ `db:generate`) e o adapter S3 — Expected: PASS.
- [x] **Step 3: `s3-object-storage.int.test.ts`** — contra o MinIO do `globalSetup`: `put` → `fetch(publicUrl(key))` anônimo devolve os bytes e o `content-type`; `remove` → o `fetch` seguinte dá 404 (ou 403 do MinIO para chave ausente; aceitar `!ok`); chave fora de `avatars/` não é legível anonimamente.
- [x] **Step 4: `avatar.int.test.ts`**

```ts
it('stores the avatar in the bucket and replaces it', async () => {
  const { agent } = await onboardedAgent(testApp);
  const first = avatarSchema.parse(
    (await agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  expect(first.avatarUrl).toMatch(/\/avatars\/[0-9a-z]+\/[0-9a-z]+\.jpg$/);
  expect((await fetch(first.avatarUrl ?? '')).ok).toBe(true);
  const second = avatarSchema.parse(
    (await agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  expect(second.avatarUrl).not.toBe(first.avatarUrl);
  expect((await fetch(first.avatarUrl ?? '')).ok).toBe(false);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.avatarUrl).toBe(second.avatarUrl);
});
```

E ainda: `{ image: 'data:image/gif;base64,R0lG' }` → 422 `invalid_avatar`; `{}` → 422 `invalid_avatar`; `DELETE /profile/avatar` → `{ avatarUrl: null }`, objeto some e `GET /profile` com `avatarUrl: null`; `DELETE /account` de quem tem foto → o objeto some do bucket.

- [x] **Step 5: Rodar `docker compose up -d` e conferir que `minio-init` criou o bucket** (`docker compose logs minio-init`) — Expected: bucket `nortly` e leitura anônima em `avatars/`.
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: store avatars in MinIO behind an object storage port`

---

### Task 7: `avatarUrl` real em perfil, summary, comunidade e salas

**Files:**

- Modify: `src/profile/domain/privacy.ts` (+ teste), `src/profile/interfaces/public-identity.repository.ts`, `src/profile/repositories/prisma-public-identity.repository.ts`, `src/profile/public-profiles.ts` (+ teste), `test/fakes/public-identity-repository.ts`
- Modify: `src/profile/use-cases/get-profile.use-case.ts` (+ teste)
- Modify: `src/shell/use-cases/get-shell-summary.use-case.ts` (+ teste), `src/shell/shell.module.ts` (importa `ProfileModule`)
- Modify: `src/community/authors.ts`, `src/community/domain/post-view.ts`, `src/community/dtos/post.dto.ts`, `src/community/mentor-views.ts`, `src/community/dtos/people.dto.ts` (`mentorSchema.avatarUrl`), `src/rooms/domain/room-view.ts`, `src/rooms/room-views.ts`, `src/rooms/dtos/room.dto.ts` (`participants[].avatarUrl`)
- Test: `src/shell/privacy-sweep.int.test.ts`, `src/shell/shell.int.test.ts`, `src/community/posts.int.test.ts`

**Interfaces:**

- Consumes: `Avatars.urlOf`, `Avatars.ownUrl` (Task 6).
- Produces: `IdentityFacts.avatarKey: string | null`; `publicIdentity(facts: IdentityFacts, viewerId: string, avatarUrlOf: (key: string) => string): PublicIdentity` com `avatarUrl` = `profileVisible && avatarKey ? avatarUrlOf(avatarKey) : null` (o dono sempre vê a própria). `PublicProfiles` injeta `Avatars` e passa `urlOf`. `AuthorView`, a view de participante e `MentorView` ganham `avatarUrl: string | null`, sempre copiado da `PublicIdentity` (Decisão 10). `GET /profile` e `GET /me/summary` usam `Avatars.ownUrl`.

- [x] **Step 1: Teste de domínio** — com `avatarKey: 'avatars/b/1.jpg'` e `urlOf = (k) => 'http://s/' + k`: visível → `avatarUrl: 'http://s/avatars/b/1.jpg'`; `showAvatar: false` e outro viewer → `null`; o próprio dono → URL.
- [x] **Step 2: Rodar `npm test -- src/profile src/shell src/community src/rooms`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 3: Integração**
  - `shell.int.test.ts`: depois de `PUT /profile/avatar`, `GET /me/summary` → `user.avatarUrl` igual ao do `PUT`; assinatura ativa (`insertSubscription`) → `plan: { tier: 'paid', aiMonthlyLimit: 10 }`.
  - `posts.int.test.ts`: autora com foto aparece com `author.avatarUrl` no feed de outra pessoa; sem foto → `null`.
  - `privacy-sweep.int.test.ts`: a Bia envia uma foto **antes** de desligar `showAvatar`; a varredura existente ("nenhum corpo traz `avatarUrl` não nulo para ela") passa a valer com foto real em feed, detalhe, salas, detalhe de sala, mentores, pessoa e summary; a própria Bia vê a URL dela em `GET /profile`, `GET /me/summary` e nos itens dela.
- [x] **Step 4: Rodar `npm run check`** — Expected: verde.
- [x] **Step 5: Commit** — `feat: serve real avatars in profile, summary, community and rooms`

---

### Task 8: IA: uso e análise de currículo (`ai-tools`)

**Files:**

- Modify: `src/common/app-error.ts` (`PayloadTooLargeError` 413, `UnsupportedMediaTypeError` 415) (+ teste)
- Modify: `src/app-setup.ts` (registra `@fastify/multipart` com `limits: { fileSize: productRules.aiResumeMaxBytes, files: 2, fields: 5, fieldSize: 20_000 }` e `throwFileSizeLimit: true`)
- Modify: `prisma/schema.prisma` (modelo `ResumeAnalysis`); migração `resume_analyses`
- Create em `src/ai-tools/`: `ai-tools.module.ts`, `index.ts`, `resume-upload.ts` (+ teste)
- `domain/suggestion.ts` (tipo `Suggestion`), `domain/usage-view.ts` (+ teste)
- `interfaces/pdf-text-extractor.ts`, `interfaces/resume-analyzer.ts`, `interfaces/resume-analysis.repository.ts`
- `services/unpdf-text-extractor.ts` (+ teste), `services/heuristic-resume-analyzer.ts` (+ teste)
- `repositories/prisma-resume-analysis.repository.ts`
- `dtos/ai-tools.dto.ts`
- `use-cases/`: `get-ai-usage`, `analyze-resume`, `get-latest-resume-analysis` (+ testes)
- `controllers/ai-tools.controller.ts`
- Create: `test/pdf.ts` (`pdfWithText(text: string): Buffer`), `test/fakes/resume-analysis-repository.ts`, `test/fakes/pdf-text-extractor.ts`, `test/ai-tools-setup.ts`
- Test: `src/ai-tools/resume.int.test.ts`
- Modify: `src/app.module.ts` (`AiToolsModule`)

**Interfaces:**

- Consumes: `PlanUsage.snapshot`, `ensureAvailable`, `consume` (Task 4).
- Produces:

```ts
export interface Suggestion {
  id: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  body: string;
}
export interface PdfTextExtractor {
  extract(pdf: Buffer): Promise<string | null>;
}
export const PDF_TEXT_EXTRACTOR: unique symbol;
export interface ResumeInput {
  resumeText: string;
  linkedinText: string | null;
  github: string | null;
}
export interface ResumeAnalyzer {
  analyze(input: ResumeInput): Promise<{ score: number; suggestions: Suggestion[] }>;
}
export const RESUME_ANALYZER: unique symbol;
export interface ResumeAnalysisRecord {
  id: string;
  userId: string;
  score: number;
  suggestions: Suggestion[];
  createdAt: Date;
}
export interface ResumeAnalysisRepository {
  create(tx: Tx, record: ResumeAnalysisRecord): Promise<void>;
  latest(tx: Tx, userId: string): Promise<ResumeAnalysisRecord | null>;
  count(tx: Tx, userId: string): Promise<number>;
  deleteAll(tx: Tx, userId: string): Promise<void>;
}
export interface ResumeUpload {
  file: Buffer | null;
  text: string | null;
  github: string | null;
  linkedinFile: Buffer | null;
  linkedinText: string | null;
}
export function readResumeUpload(request: FastifyRequest): Promise<ResumeUpload>;
```

- `readResumeUpload` (helper da raiz, Decisão 5): requisição não multipart → `ValidationError` (`invalid_body`); partes `file`/`linkedinFile` com tipo diferente de `application/pdf` **e** nome sem `.pdf`, ou bytes sem o prefixo `%PDF-` → `UnsupportedMediaTypeError('unsupported_file', 'Send a PDF')`; arquivo acima do limite (erro `FST_REQ_FILE_TOO_LARGE` do `toBuffer()`) → `PayloadTooLargeError('file_too_large', 'File larger than 5 MB')`; campos de texto aparados, vazios viram `null`; campos desconhecidos ignorados. Nada é logado.
- `UnpdfTextExtractor`: `extractText` do `unpdf` com `mergePages: true`; exceção → `null`. Se o `nest build` emitir `require('unpdf')` e o `dist/` não carregar, usar `await import('unpdf')` dentro do método.
- `HeuristicResumeAnalyzer` (Decisão 6), sobre o texto do currículo + LinkedIn em minúsculas e sem acento: `sections` = quantas de `['experiencia', 'projetos', 'formacao', 'habilidades']` aparecem; `numbers` = ocorrências de `/\d+(?:[.,]\d+)?\s*%?/`; `extras` = `github` não nulo + `linkedinText` não nulo. `score = min(95, 50 + sections * 8 + (numbers >= 2 ? 6 : 0) + extras * 4)`. Sugestões, nesta ordem: `s-keywords` (`high`) se `sections < 3`; `s-numbers` (`medium`) se `numbers < 2`; `s-order` (`low`) sempre; títulos e textos copiados do mock (`W/src/mocks/ai-tools.handlers.ts`).
- `AnalyzeResumeUseCase.execute(userId: string, upload: ResumeUpload): Promise<ResumeAnalysisView>`: transação curta com `ensureAvailable`; extrai `file` e `linkedinFile` (`null` → `UnprocessableError('resume_unreadable', 'Could not read the resume')`); `resumeText` = texto do PDF ou `text`; `resumeText.trim().length < 40` → `resume_unreadable`; `github` fora da regex do web (`/^(https?:\/\/)?(www\.)?(github\.com\/)?[A-Za-z0-9-]{1,39}\/?$/`) → 422 `invalid_body`; analisa fora da transação; transação com `consume` e `create` (Decisão 8). O controller responde 201.
- `usageView(snapshot: PlanSnapshot)` em `domain/usage-view.ts` → `aiUsageSchema` do web: `{ tier, limit, resume: { used: min(used, limit), remaining: max(0, limit − used) }, interview: {...} }`.

Modelo: `ResumeAnalysis` (`resume_analyses`): `id`, `userId` (FK cascade), `score Int`, `suggestions Json`, `createdAt`; `@@index([userId, createdAt])`. O repositório converte o `Json` com um schema zod de `Suggestion[]` (nada do Prisma sai).

Endpoints (respostas: `W/src/features/ai-tools/schemas/ai-tools.schema.ts`):

| Rota                             | Corpo                                                                | Sucesso                          | Erros                                                                                                             |
| -------------------------------- | -------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `GET /ai/usage`                  | —                                                                    | 200 `aiUsageSchema`              | 401                                                                                                               |
| `POST /ai/resume/analyses`       | multipart (`file`, `text`, `github`, `linkedinFile`, `linkedinText`) | 201 `resumeAnalysisSchema`       | 403 `ai_limit_reached`, 413 `file_too_large`, 415 `unsupported_file`, 422 `resume_unreadable`, 422 `invalid_body` |
| `GET /ai/resume/analyses/latest` | —                                                                    | 200 `latestResumeAnalysisSchema` | 401                                                                                                               |

- [x] **Step 1: Testes unitários**
  - `HeuristicResumeAnalyzer`: texto com as 4 seções, `30%` e `2 anos`, `github: 'ana'` → `{ score: 92, suggestions: [s-order] }`; texto de 40 letras sem seção nem número → `{ score: 50 }` com `s-keywords`, `s-numbers`, `s-order`; mesma entrada duas vezes → mesma saída.
  - `AnalyzeResumeUseCase` com fakes: extrator devolvendo `null` → `resume_unreadable` e nenhum consumo; `consume` recusando → `ai_limit_reached` e nenhuma análise gravada; sucesso grava análise e um consumo `resume`.
  - `usageView`: pago com `used.resume: 12` → `{ used: 10, remaining: 0 }`.
  - `UnpdfTextExtractor`: `pdfWithText('Experiencia em projetos')` → contém `Experiencia`; `Buffer.from('%PDF-1.4 lixo')` → `null`.
- [x] **Step 2: `test/pdf.ts`** — monta um PDF 1.4 de uma página com fonte `Helvetica` e um objeto de conteúdo `BT /F1 12 Tf 72 720 Td (<texto escapado>) Tj ET`, calculando os offsets do `xref` a partir dos bytes já escritos.
- [x] **Step 3: Rodar `npm test -- src/ai-tools src/common`** — Expected: FAIL. Instalar `@fastify/multipart` e `unpdf` (`npm i -E`), implementar modelo, migração `resume_analyses` (+ `db:generate`), serviços, helper, use-cases — Expected: PASS.
- [x] **Step 4: `resume.int.test.ts`**

```ts
it('analyzes a pdf once a month on the free plan', async () => {
  const { agent } = await onboardedAgent(testApp);
  const pdf = pdfWithText('Experiencia: 3 anos. Projetos: API com 40% menos latencia. Formacao.');
  const created = resumeAnalysisSchema.parse(
    (await agent.post('/ai/resume/analyses').attach('file', pdf, 'curriculo-erro.pdf').expect(201))
      .body,
  );
  expect(created.score).toBeGreaterThan(0);
  const usage = aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body);
  expect(usage).toMatchObject({ tier: 'free', limit: 1, resume: { used: 1, remaining: 0 } });
  await agent
    .post('/ai/resume/analyses')
    .attach('file', pdf, 'curriculo.pdf')
    .expect(403)
    .expect((res) => expect(res.body).toMatchObject({ code: 'ai_limit_reached' }));
  const latest = latestResumeAnalysisSchema.parse(
    (await agent.get('/ai/resume/analyses/latest').expect(200)).body,
  );
  expect(latest.analysis?.id).toBe(created.id);
});
```

E ainda: `field('text', <60 caracteres>)` → 201; texto de 39 caracteres → 422 `resume_unreadable`; PDF de `productRules.aiResumeMaxBytes + 1` bytes → 413 `file_too_large`; `attach('file', Buffer.from('oi'), 'cv.pdf')` → 415 `unsupported_file`; PDF sem texto (`pdfWithText('')`) → 422 `resume_unreadable`; corpo JSON → 422 `invalid_body`; `github: 'not a user!'` → 422 `invalid_body`; usuário pago (`insertSubscription`) com 10 análises → a 11ª dá 403; duas análises em paralelo com 1 uso restante → status `[201, 403]` e uma só linha em `resume_analyses` e em `ai_usages`; `resume_analyses` não tem coluna de texto nem de arquivo (a varredura das colunas de `information_schema.columns` só traz `id`, `user_id`, `score`, `suggestions`, `created_at`); sem análise → `{ analysis: null }`.

- [x] **Step 5: Dtos, controller e `AiToolsModule`** (importa `BillingModule`, `TrailModule`; provê `PDF_TEXT_EXTRACTOR`, `RESUME_ANALYZER`, repositório, `CLOCK`); registrar no `AppModule`.
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: add ai usage and deterministic resume analysis with monthly quota`

---

### Task 9: IA: entrevista (`ai-tools`)

**Files:**

- Modify: `prisma/schema.prisma` (modelos `InterviewQuestion`, `InterviewSession`); migração `interviews`
- Modify: `test/catalog.ts`, `test/catalog-data.ts` (perguntas: 5 para `back-end`, 2 para `cloud`, nenhuma para `front-end`)
- Create em `src/ai-tools/`: `interfaces/interview-evaluator.ts`, `interfaces/interview.repository.ts`, `services/duration-interview-evaluator.ts` (+ teste), `repositories/prisma-interview.repository.ts`, `use-cases/start-interview`, `complete-interview`, `discard-interview` (+ testes); Modify: `dtos/ai-tools.dto.ts`, `controllers/ai-tools.controller.ts` (ou `controllers/interview.controller.ts` se passar de 250 linhas), `ai-tools.module.ts`
- Create: `test/fakes/interview-repository.ts`
- Test: `src/ai-tools/interview.int.test.ts`

**Interfaces:**

- Consumes: `PlanUsage` (Task 4), `Trails.require` (Plano 2).
- Produces:

```ts
export interface InterviewAnswer {
  questionId: string;
  durationSeconds: number;
  autoSent: boolean;
  repeats: number;
}
export interface InterviewEvaluator {
  evaluate(input: {
    questionIds: string[];
    answers: InterviewAnswer[];
  }): Promise<{ score: number; suggestions: Suggestion[] }>;
}
export const INTERVIEW_EVALUATOR: unique symbol;
export interface InterviewSessionRecord {
  id: string;
  userId: string;
  questionIds: string[];
  startedAt: Date;
  completedAt: Date | null;
  score: number | null;
  suggestions: Suggestion[] | null;
}
export interface InterviewRepository {
  questionsFor(tx: Tx, careerId: string, limit: number): Promise<{ id: string; prompt: string }[]>;
  deletePending(tx: Tx, userId: string): Promise<void>;
  create(
    tx: Tx,
    session: Pick<InterviewSessionRecord, 'id' | 'userId' | 'questionIds' | 'startedAt'>,
  ): Promise<void>;
  findPending(tx: Tx, userId: string, id: string): Promise<InterviewSessionRecord | null>;
  complete(
    tx: Tx,
    id: string,
    result: { score: number; suggestions: Suggestion[]; at: Date },
  ): Promise<boolean>;
  deletePendingById(tx: Tx, userId: string, id: string): Promise<void>;
  countCompleted(tx: Tx, userId: string): Promise<number>;
  deleteAll(tx: Tx, userId: string): Promise<void>;
}
```

- `DurationInterviewEvaluator`: `answered` = respostas com `durationSeconds >= 2`; `balanced` = entre 20 e 80; `score = min(96, 48 + answered * 4 + balanced * 4)`; sugestões `i-direct` e `i-example` sempre, `i-complete` se alguma pergunta da sessão ficou sem resposta respondida; textos do mock.
- `StartInterviewUseCase.execute(userId)`: `Trails.require` (sem matrícula → 409 `onboarding_required`); `ensureAvailable(..., 'interview')`; `questionsFor(career.id, 5)` vazio → `ConflictError('no_interview_questions', 'No interview questions for this career')`; `deletePending` e `create` → `{ id, questions, maxAnswerSeconds: 90, maxMinutes: 10 }` (201).
- `CompleteInterviewUseCase.execute(userId, id, answers)`: corpo `{ answers }` com zod (`questionId` string, `durationSeconds` inteiro de 0 a 90, `autoSent` booleano, `repeats` inteiro ≥ 0; senão 422 `invalid_body`); sessão pendente do usuário ausente → 404 `interview_not_found`; lista vazia, `questionId` fora da sessão ou repetido → 422 `invalid_answers`; avalia; numa transação: `consume` e `complete` condicional (`where completedAt is null`; `false` → 404 `interview_not_found`). 200 com `interviewResultSchema`.
- `DiscardInterviewUseCase.execute(userId, id)` → `deletePendingById`; 204 sempre.

Modelos: `InterviewQuestion` (`interview_questions`): `id` (slug), `careerId` (FK `careers`), `position Int`, `prompt String`; `@@unique([careerId, position])`. `InterviewSession` (`interview_sessions`): `id`, `userId` (FK cascade), `questionIds String[]`, `startedAt`, `completedAt DateTime?`, `score Int?`, `suggestions Json?`; `@@index([userId, startedAt])`.

Endpoints (respostas: `W/src/features/ai-tools/schemas/ai-tools.schema.ts`):

| Rota                               | Corpo         | Sucesso                      | Erros                                                                                        |
| ---------------------------------- | ------------- | ---------------------------- | -------------------------------------------------------------------------------------------- |
| `POST /ai/interviews`              | —             | 201 `interviewSessionSchema` | 403 `ai_limit_reached`, 409 `onboarding_required`, 409 `no_interview_questions`              |
| `POST /ai/interviews/:id/complete` | `{ answers }` | 200 `interviewResultSchema`  | 404 `interview_not_found`, 403 `ai_limit_reached`, 422 `invalid_answers`, 422 `invalid_body` |
| `DELETE /ai/interviews/:id`        | —             | 204                          | 401                                                                                          |

- [x] **Step 1: Testes unitários** — avaliador: 5 respostas de 30 s → `min(96, 48 + 20 + 20) = 88`, sem `i-complete`; 5 respostas de 1 s → 48 com `i-complete`; nenhuma falha na primeira tentativa. `CompleteInterviewUseCase`: `questionId` estranho → `invalid_answers`; cota esgotada → `ai_limit_reached` e a sessão continua pendente no fake.
- [x] **Step 2: Rodar `npm test -- src/ai-tools`** — Expected: FAIL. Implementar modelos, migração `interviews` (+ `db:generate`), perguntas do catálogo de teste, serviço, repositório e use-cases — Expected: PASS.
- [x] **Step 3: `interview.int.test.ts`**

```ts
it('starts without consuming and completes once', async () => {
  const { agent } = await onboardedAgent(testApp);
  const session = interviewSessionSchema.parse(
    (await agent.post('/ai/interviews').expect(201)).body,
  );
  expect(session).toMatchObject({ maxAnswerSeconds: 90, maxMinutes: 10 });
  expect(session.questions).toHaveLength(5);
  expect(aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body).interview.used).toBe(
    0,
  );
  const answers = session.questions.map((q) => ({
    questionId: q.id,
    durationSeconds: 1,
    autoSent: false,
    repeats: 0,
  }));
  const result = interviewResultSchema.parse(
    (await agent.post(`/ai/interviews/${session.id}/complete`).send({ answers }).expect(200)).body,
  );
  expect(result.score).toBe(48);
  await agent.post(`/ai/interviews/${session.id}/complete`).send({ answers }).expect(404);
  expect(aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body).interview.used).toBe(
    1,
  );
});
```

E ainda: começar de novo apaga a pendente anterior (completar a antiga → 404 `interview_not_found`); `DELETE /ai/interviews/<id>` → 204 e completar depois → 404; `DELETE` de id inexistente → 204; sessão de outra pessoa → 404; `{ answers: [] }` → 422 `invalid_answers`; `durationSeconds: 91` → 422 `invalid_body`; usuário de `cloud` recebe 2 perguntas; com a cota gasta, `POST /ai/interviews` → 403; duas conclusões paralelas da mesma sessão → `[200, 404]` e um só consumo.

- [x] **Step 4: Rodar `npm run check`** — Expected: verde.
- [x] **Step 5: Commit** — `feat: add career interviews scored by answer durations`

---

### Task 10: Resultados salvos e figurinhas de IA reais

**Files:**

- Create: `src/ai-tools/saved-ai-results.ts` (+ teste); Modify: `src/ai-tools/index.ts`, `ai-tools.module.ts` (exporta `SavedAiResults`)
- Modify: `src/account/account.module.ts` (importa `AiToolsModule`; `{ provide: SAVED_RESULTS_READER, useExisting: SavedAiResults }`); Delete: `src/account/services/no-saved-results.ts` (+ teste)
- Create: `src/album/ai-usage-facts.ts` (+ teste); Modify: `src/album/album.module.ts` (importa `BillingModule`; `{ provide: AI_USAGE_FACTS_READER, useClass: MeteredAiUsageFacts }`); Delete: `src/album/services/no-ai-usage-facts-reader.ts`
- Test: `src/account/account.int.test.ts`, `src/album/album.int.test.ts`, `src/account/purge.int.test.ts`

**Interfaces:**

- Produces: `SavedAiResults` (helper da raiz de `ai-tools`, satisfaz `SavedResultsReader` estruturalmente): `counts` = `{ resume: ResumeAnalysisRepository.count, interview: InterviewRepository.countCompleted }`; `clear(tx, userId, 'resume')` → `deleteAll` das análises; `'interview'` → `deleteAll` das sessões. `MeteredAiUsageFacts` (helper da raiz de `album`, como `LiveCommunityFacts`): `PlanUsage.usedTools` → `{ usedResume, usedInterview }`. Limpar resultados não mexe em `ai_usages`: a cota e a figurinha ficam.

- [x] **Step 1: Testes unitários** — `SavedAiResults` com fakes (2 análises, 1 entrevista concluída e 1 pendente) → `{ resume: 2, interview: 1 }`; `clear('resume')` zera só currículo. `MeteredAiUsageFacts` com `usedTools` `{ resume: true, interview: false }` → `{ usedResume: true, usedInterview: false }`.
- [x] **Step 2: Rodar `npm test -- src/ai-tools src/album src/account`** — Expected: FAIL. Implementar e trocar os providers — Expected: PASS.
- [x] **Step 3: Integração**
  - `account.int.test.ts`: depois de uma análise e uma entrevista concluída → `savedResults: { resume: 1, interview: 1 }`; `DELETE /account/saved-results/resume` → `{ resume: 0, interview: 1 }` e `GET /ai/resume/analyses/latest` → `{ analysis: null }`; `GET /ai/usage` continua com `resume.used: 1`.
  - `album.int.test.ts`: figurinhas `resume` e `interview` bloqueadas para usuário novo; depois de uma análise → `resume` desbloqueada e `isNew`; continua desbloqueada depois de limpar os resultados; começar entrevista sem concluir não desbloqueia `interview`.
  - `purge.int.test.ts`: a usuária da varredura também tem análise, entrevista, assinatura, consumo e avatar; a varredura de FKs continua zerada (as tabelas novas entram por terem FK para `users`).
- [x] **Step 4: Rodar `npm run check`** — Expected: verde.
- [x] **Step 5: Commit** — `feat: count saved ai results and unlock ai stickers from metered usage`

---

### Task 11: Rotinas de notificação (lembrete diário, streak em risco, sala começando)

**Files:**

- Create em `src/notifications/`: `domain/reminder-window.ts` (+ teste), `interfaces/reminder-audience.repository.ts`, `repositories/prisma-reminder-audience.repository.ts`, `use-cases/send-daily-reminders`, `use-cases/warn-streak-risk` (+ testes); Modify: `notifications.module.ts`, `index.ts` (exporta os dois use-cases)
- Create em `src/rooms/`: `use-cases/notify-starting-rooms` (+ teste); Modify: `interfaces/room.repository.ts` + Prisma (`listStartingBetween`), `rooms.module.ts` (importa `NotificationsModule`), `index.ts`
- Create: `test/fakes/reminder-audience-repository.ts`, `test/jobs.ts` (`insertStudyDay(testApp, userId, day: string)`, `pushedToday(testApp, userId): Promise<number>`)
- Test: `src/notifications/reminders.int.test.ts`, `src/rooms/room-starting.int.test.ts`

**Interfaces:**

- Consumes: `Notifier.notify`/`deliver` (Plano 3, com a trava da Task 1), `Moderation.hiddenFor` (Plano 3).
- Produces:

```ts
export interface ReminderWindow {
  day: string;
  from: string;
  to: string;
}
export function reminderWindow(at: Date, minutes: number): ReminderWindow;
export function inStreakRiskWindow(at: Date, riskTime: string, minutes: number): boolean;
export interface ReminderAudienceRepository {
  dailyReminderDue(tx: Tx, window: ReminderWindow): Promise<string[]>;
  streakAtRisk(tx: Tx, today: string, yesterday: string): Promise<string[]>;
}
export class SendDailyRemindersUseCase {
  execute(at: Date): Promise<number>;
}
export class WarnStreakRiskUseCase {
  execute(at: Date): Promise<number>;
}
export class NotifyStartingRoomsUseCase {
  execute(at: Date): Promise<number>;
}
```

- `reminderWindow`: `to = timeKey(at)`, `from = timeKey(at − minutes)` limitado a `'00:00'` quando cai no dia anterior; `day = dayKey(at)`. `inStreakRiskWindow`: `riskTime <= timeKey(at) < riskTime + minutes`.
- `dailyReminderDue` (Decisão 11): usuários com `closed_at` nulo, onboarding concluído e matrícula; `coalesce(notification_preferences.reminder_time, onboarding_profiles.reminder_time, '19:30')` entre `from` e `to` (inclusive); sem linha em `study_activities` com `day = window.day`. A preferência `dailyReminder` fica com o `Notifier`. `streakAtRisk` (Decisão 12): usuários abertos com atividade em `yesterday` e nenhuma em `today`.
- Cada destinatário numa transação própria; `deliver` depois do commit; o retorno é quantas notificações foram gravadas.
- Textos: lembrete `{ title: 'Hora de estudar', body: 'Sua próxima tarefa está esperando. 15 minutos já contam o dia.' }`; streak `{ title: 'Seu streak está em risco', body: 'Estude 15 minutos até a meia-noite para manter a sequência.' }`; sala `{ title: 'Sala começando', body: '<nome> começa às <19h30>.' }` (hora no formato de `room-view`).
- `NotifyStartingRoomsUseCase` (Decisão 13): `listStartingBetween(tx, at, at + 15 min)` (não canceladas, `startsAt > at` e `<= at + 15 min`) com os lembretes; pula quem bloqueou o criador; `actorId` = criador.

- [x] **Step 1: Testes unitários**
  - `reminderWindow(new Date('2026-10-21T22:35:00Z'), 10)` → `{ day: '2026-10-21', from: '19:25', to: '19:35' }`; às `00:04` SP → `from: '00:00'`.
  - `inStreakRiskWindow` em 21:29 → `false`, 21:30 → `true`, 21:39 → `true`, 21:40 → `false`.
  - `SendDailyRemindersUseCase` com fakes: dois destinatários → `notify` duas vezes com `dedupeKey: 'daily-reminder:2026-10-21'`, `kind: 'stage'`, `preference: 'dailyReminder'`.
  - `WarnStreakRiskUseCase` fora da janela → 0 sem consultar o repositório.
  - `NotifyStartingRoomsUseCase`: quem bloqueou o criador não recebe.
- [x] **Step 2: Rodar `npm test -- src/notifications src/rooms`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 3: `reminders.int.test.ts`** (os use-cases vêm do container com `testApp.app.get(...)` e recebem `at` explícito)
  - Usuário com `PATCH /notifications/preferences { reminderTime: '19:30' }` → `execute(atDayTime(hoje, '19:35'))` grava uma notificação; rodar de novo no mesmo instante e às `19:38` → continua uma; às `19:41` (fora da janela) → nada novo; usuário com `insertStudyDay` hoje → nada; `dailyReminder: false` → nada; conta fechada (`markClosed`) → nada.
  - Streak: `insertStudyDay` ontem → `execute(atDayTime(hoje, '21:31'))` grava `kind: 'streak'`; quem estudou hoje ou não estudou ontem → nada.
  - Cota: usuário com 2 pushes hoje recebe o lembrete no centro com `pushed_at` nulo (`pushedToday` continua 2).
- [x] **Step 4: `room-starting.int.test.ts`** — sala inserida (`insertRoom`) começando em 10 min com lembrete de duas pessoas → `execute(now)` grava `kind: 'room'` para as duas (uma delas o criador); de novo → nada novo; sala em 20 min → nada; sala cancelada → nada; quem bloqueou o criador → nada; preferência `studyRooms: false` → nada.
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add daily reminder, streak at risk and room starting notification routines`

---

### Task 12: Módulo `jobs` (agendador em processo)

**Files:**

- Modify: `src/config/env.ts` (`JOBS_ENABLED`, padrão `true`) (+ teste), `.env.example`
- Create em `src/jobs/`: `jobs.module.ts`, `index.ts`, `scheduled-jobs.ts` (+ teste), `interfaces/job-scheduler.ts`, `services/croner-job-scheduler.ts` (+ teste)
- Create: `test/fakes/job-scheduler.ts`
- Modify: `src/app.module.ts` (`JobsModule`)

**Interfaces:**

- Consumes: `RenewSubscriptionsUseCase` (Task 5), `SendDailyRemindersUseCase`, `WarnStreakRiskUseCase` (Task 11), `NotifyStartingRoomsUseCase` (Task 11), `PurgeClosedAccountsUseCase` (Plano 3; ganha `execute(at: Date)` em vez de ler o relógio, com o teste ajustado).
- Produces:

```ts
export interface ScheduledJob {
  name: string;
  cron: string;
  run: () => Promise<unknown>;
}
export interface JobScheduler {
  start(jobs: readonly ScheduledJob[]): void;
  stop(): void;
}
export const JOB_SCHEDULER: unique symbol;
export class ScheduledJobs implements OnApplicationBootstrap, OnApplicationShutdown {}
```

- `ScheduledJobs` (helper da raiz) monta a lista da Decisão 14 (`subscription-renewal`, `daily-reminder`, `streak-risk`, `room-starting`, `account-purge`), cada `run` chamando o use-case com `clock.now()` e embrulhado: loga `info` `{ event: 'job_finished', job, result, ms }` e, em erro, `warn` `{ event: 'job_failed', job }` sem relançar. `onApplicationBootstrap` chama `scheduler.start(jobs)` só com `JOBS_ENABLED`; `onApplicationShutdown` chama `stop()`.
- `CronerJobScheduler`: `new Cron(job.cron, { timezone: 'America/Sao_Paulo', protect: true, name: job.name }, job.run)` para cada job; `stop` para todos.

- [x] **Step 1: Testes unitários** — `ScheduledJobs` com `FakeJobScheduler`: com `JOBS_ENABLED` registra os 5 nomes com as expressões da Decisão 14; sem, não chama `start`; um `run` que lança não propaga e loga `job_failed`; `shutdown` chama `stop`. `CronerJobScheduler`: `start` com um job `* * * * * *` (segundos) cria um `Cron` com `isRunning()` verdadeiro; depois de `stop`, `isRunning()` é falso para todos (o adapter expõe a lista criada só para o teste por um método `running(): number`).
- [x] **Step 2: Rodar `npm test -- src/jobs src/account`** — Expected: FAIL. Instalar `croner` (`npm i -E`), implementar — Expected: PASS.
- [x] **Step 3: Conferir que o app de teste não agenda nada** (`createTestApp` já passa `JOBS_ENABLED: 'false'` desde a Task 6) e rodar `npm run dev` por um minuto com `LOG_LEVEL=info` — Expected: um `job_finished` de `daily-reminder` e de `room-starting` no log.
- [x] **Step 4: Rodar `npm run check`** — Expected: verde.
- [x] **Step 5: Commit** — `feat: schedule renewals, reminders, room warnings and account purge in process`

---

### Task 13: Seed, documentação e ADR 0004

**Files:**

- Create: `src/database/seed-interviews.ts` (5 perguntas por carreira publicada; as de `back-end` com os prompts do mock `q-sobre-voce`, `q-abrir-site`, `q-api-rest`, `q-projeto`, `q-travou`), `src/database/seed-ai-billing.ts`
- Modify: `src/database/seed-content.ts` ou `seed-all.ts` (chama `seedInterviews`), `src/database/seed-social-kit.ts` ou um `seed-ai-kit.ts` (monta `AnalyzeResumeUseCase`, `SubscribeUseCase` com `new`), `src/database/seed.ts` (mensagem final)
- Create: `docs/adr/0004-plan-usage-and-scheduled-jobs.md`
- Modify: `CLAUDE.md`, `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md`, `docs/backlog.md`
- Test: `src/database/seed-all.int.test.ts`

**Interfaces:**

- Consumes: `AnalyzeResumeUseCase`, `SubscribeUseCase` (com `FakePaymentGateway`), `SeedClock` e `SeedKit`. O seed não sobe o storage: sem avatares.
- Produces: `seedAiAndBilling(kit, tx, now, people): Promise<void>` no fim do `seedAll`: Ana analisa um currículo em modo texto 40 dias antes de `now` (fica no mês anterior: cota do mês livre, figurinha `resume` e resultado salvo); Carla assina com cartão `4242` 10 dias antes.

- [x] **Step 1: Estender `seed-all.int.test.ts`**

```ts
it('seeds ai history, a paid mentor and interview questions', async () => {
  const ana = await signIn(testApp, 'ana@nortly.dev');
  expect(aiUsageSchema.parse((await ana.get('/ai/usage').expect(200)).body)).toMatchObject({
    tier: 'free',
    resume: { used: 0, remaining: 1 },
  });
  const latest = latestResumeAnalysisSchema.parse(
    (await ana.get('/ai/resume/analyses/latest').expect(200)).body,
  );
  expect(latest.analysis).not.toBeNull();
  const session = interviewSessionSchema.parse((await ana.post('/ai/interviews').expect(201)).body);
  expect(session.questions.map((q) => q.id)).toContain('q-api-rest');
  const carla = await signIn(testApp, 'carla@nortly.dev');
  const plan = planOverviewSchema.parse((await carla.get('/plans').expect(200)).body);
  expect(plan.subscription).toMatchObject({ tier: 'paid', status: 'active', cardLast4: '4242' });
});
```

E ainda: álbum da Ana com `resume` desbloqueada; `GET /account` da Ana com `savedResults: { resume: 1, interview: 0 }`.

- [x] **Step 2: Rodar `npm run test:int -- src/database/seed-all`** — Expected: FAIL. Implementar (cada `seed-*.ts` ≤ 250 linhas) — Expected: PASS.
- [x] **Step 3: Rodar `npm run db:seed` duas vezes seguidas** (Postgres do compose; se a 5432 estiver ocupada, `POSTGRES_PORT=5433 docker compose up -d` e `DATABASE_URL` com 5433) — Expected: sucesso nas duas.
- [x] **Step 4: Documentação**
  - `docs/adr/0004-plan-usage-and-scheduled-jobs.md` (status aceito): `billing` dono de assinatura, período e consumo; `usagePeriod` único; troca de plano no meio do período; trava consultiva por usuário (`lockFor`) para push, cota, assinatura e trilha em revisão; análise fora da transação e consumo dentro; arquivo de currículo só em memória; avatar público por chave com ULID e só entregue quando `profileVisible`; jobs como use-cases idempotentes (dedupe, atualização condicional, janela de 10 min) disparados por `croner` em processo atrás de `JobScheduler`; por que instância única basta e o que muda com fila.
  - `CLAUDE.md`: módulos `billing`, `ai-tools`, `storage`, `jobs`; grafo novo (`auth` → `mail`, `billing`; `profile` → + `storage`; `ai-tools` → `billing`, `trail`; `album` → + `billing`; `account` → + `ai-tools`; `rooms` → + `notifications`; `shell` → + `profile`; `jobs` → `billing`, `notifications`, `rooms`, `account`); portas novas (`PaymentGateway`, `ObjectStorage`, `PdfTextExtractor`, `ResumeAnalyzer`, `InterviewEvaluator`, `JobScheduler`) e as que deixaram de ser falsas (`PlanTierReader`, `SavedResultsReader`, `AiUsageFactsReader`); MinIO no compose e portas configuráveis; env novo; `test/minio.ts`, `test/billing.ts`, `test/pdf.ts`, `test/avatar.ts`, `test/jobs.ts`, `test/billing-setup.ts`, `test/ai-tools-setup.ts`; seed com IA e plano; armadilhas: `JOBS_ENABLED=false` no app de teste, `lockFor` antes de contar, `@fastify/multipart` registrado no `configureApp`.
  - Roadmap: linha do Plano 4 com "concluído" fica para a Task 17.
  - Backlog: gateway real com idempotência e webhook; reembolso dentro de `refundDays`; Pix; fila para os jobs se houver mais de uma instância; CDN e URL assinada para avatar; redimensionamento de avatar no servidor.
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: seed ai history, a paid mentor and interview questions and document plan usage and jobs`

---

### Task 14: Web: API por padrão, `dev:mock` e refresh silencioso

Repo: `W/`. Sem testes automatizados (Global Constraints).

**Files:**

- Modify: `W/src/shared/lib/env.ts` (`apiMock` = `VITE_API_MOCK === 'true'`), `W/package.json` (`"dev:mock": "VITE_API_MOCK=true vite"`), `W/src/shared/lib/http.ts`
- Modify: `W/scripts/design-shoot.ts`, `W/scripts/design-compare.ts`, `W/scripts/shoot-route.ts` (mensagem de ajuda: `design:*` pedem o app em `dev:mock`; `shoot-route` funciona nos dois)
- Modify: `W/CLAUDE.md` (tabela de comandos: `npm run dev` contra a API em `127.0.0.1:3333`, `npm run dev:mock` com MSW; login de demo vale nos dois)

**Interfaces:**

- Produces em `http.ts`: interceptor de resposta que, para um 401 cuja URL não começa por `/auth/` nem é `/onboarding/register`, e cuja config ainda não foi repetida (um `WeakSet<object>` de configs repetidas, sem `as`), chama `refreshSession()`; `refreshSession` guarda uma única `Promise` em voo (`http.post('/auth/refresh')`, zerada no `finally`); sucesso → repete a requisição original uma vez; falha → `unauthorizedHandler()` e rejeita com o `ApiError` original. O 401 de `/auth/login` continua chegando ao hook de login como hoje.

- [x] **Step 1: Implementar `env.ts`, script e interceptor.**
- [x] **Step 2: Rodar `npm run check` no web** — Expected: verde.
- [x] **Step 3: Verificação manual** — API e web rodando (`npm run dev` nos dois); logar como Ana; apagar o cookie `nortly_access` no DevTools; navegar → a página carrega e a aba Network mostra um único `POST /api/auth/refresh` mesmo com várias queries em paralelo; apagar os dois cookies → ida para `/entrar` sem laço de refresh. `npm run dev:mock` continua abrindo o app com MSW.
- [x] **Step 4: Commit (web)** — `feat: use the real api by default and refresh the session silently`

---

### Task 15: Web: contrato da API real

**Files:**

- Modify: `W/src/features/community/schemas/post.schema.ts` (`careerIdSchema`, `postTagSchema` → `z.string().min(1)`; `authorSchema.avatarUrl`), `W/src/features/community/interfaces/post.interface.ts` (`PostTag`, `CareerId` → `string`; `avatarUrl` no autor), `W/src/features/community/schemas/mentor.schema.ts` (`careerId` nulável, `level` e `streakDays` nuláveis, `avatarUrl`), `W/src/features/community/interfaces/mentor.interface.ts`, `W/src/features/community/schemas/room.schema.ts` e `room.interface.ts` (`participants[].avatarUrl`), `W/src/features/mentorship/schemas/mentorship.schema.ts` (`trailCareerSchema` → `z.string().min(1)`) e `mentorship.interface.ts` (`TrailCareer` → `string`)
- Modify: listas fixas para carreiras do conteúdo: `community/components/room-filters.tsx`, `community/components/create-room-form.tsx`, `community/hooks/use-create-room.ts`, `community/hooks/use-rooms-tab.ts`, `community/hooks/use-post-composer.ts` (`tagFor`: `'duvida'` com `?`, senão a carreira do usuário do summary), `mentorship/components/trail-form-card.tsx`, `mentorship/hooks/use-trail-form.ts`; rótulos de carreira das i18n (`community/i18n/pt-br.ts`, `mentorship/i18n/pt-br.ts`) trocados pelo `name` da carreira; `duvida` e `conquista` mantêm rótulo de i18n
- Create: hook `useCareers()` no feature que já chama `GET /onboarding/careers` (exportado pelo `index.ts` dele), devolvendo só as publicadas
- Modify: componentes que mostram mentor (`mentor-card.tsx`, `person-header.tsx` e onde `level`/`streakDays`/`careerId` aparecem) escondendo o dado nulo; `author-avatar.tsx`, `participant-list.tsx`, `mentor-card.tsx` mostrando a foto quando `avatarUrl` não é nulo (iniciais como hoje quando é)
- Modify: mocks que montam esses objetos (`W/src/mocks/community*.ts`, `mentorship*.ts`) para devolver `avatarUrl: null` e continuar passando no schema

- [x] **Step 1: Schemas e tipos** — Run: `npm run typecheck` no web — Expected: os erros apontam exatamente os usos das listas fixas e dos campos nuláveis.
- [x] **Step 2: Corrigir os usos (hook de carreiras, componentes, mocks)** — Run: `npm run check` no web — Expected: verde.
- [x] **Step 3: Verificação manual contra a API com o seed** — filtro de salas lista `Back-end`, `Cloud`, `Dados` vindos da API; criar sala em `dados`; post com `?` sai com tag `duvida`; mentora com `showLevelStreak` desligada (via `PATCH /profile/privacy` da Carla) aparece sem nível e streak e a tela não quebra; foto enviada no perfil aparece no post da pessoa para outra conta.
- [x] **Step 4: Commit (web)** — `feat: take careers from content and accept private mentor fields and avatars`

---

### Task 16: Web: fim do protótipo da mentoria e "público por padrão"

**Files:**

- Delete: `W/src/features/mentorship/hooks/use-prototype-status.ts`, `W/src/features/mentorship/components/prototype-tabs.tsx`
- Modify: `W/src/features/mentorship/services/mentorship.service.ts` (sem `showStatus`, `showTrailOutcome`), `interfaces/mentorship.interface.ts` (sem `PrototypeStatus`; `TrailOutcome` fica se ainda usado), `hooks/use-mentorship-page.ts`, `hooks/use-mentorship-section.ts`, `hooks/use-trail-page.ts`, `components/mentorship-section-card.tsx`, `components/mentor-pending.tsx`, `components/trail-review.tsx`, `pages/mentorship-section.tsx`, `pages/mentorship-page.tsx`, `pages/trail-content.tsx`, `i18n/pt-br.ts` (blocos `section.prototype`, `pending.prototypeTitle/Body`, `trail.review.prototypeTitle/Body`, `trail.outcomeError`)
- Modify: `W/src/mocks/mentorship.handlers.ts` (remove `/mentorship/prototype` e `/mentorship/trail/prototype`)
- Modify: `W/scripts/design-prepare/trilha-de-mentor.ts` (em vez de clicar na aba de protótipo, grava o estado `verified` no store do mock em `localStorage` com `page.evaluate`, no formato de `W/src/mocks/mentorship-store.ts`, antes de abrir `/mentoria/trilha`)
- Modify (público por padrão): `W/CLAUDE.md:63` ("Perfil público por padrão"), `W/src/features/shell/i18n/pt-br.ts:142`, `W/src/features/onboarding/i18n/pt-br.ts:15`, `W/src/features/profile/i18n/pt-br.ts:97` e `:10` se o rótulo depender da regra, `W/src/features/ranking/i18n/pt-br.ts:27`, `W/src/mocks/profile-store.ts:46-55` (flags começam `true`)

- [x] **Step 1: Remover o protótipo** — Run: `grep -rn "prototype" W/src` — Expected: nenhuma ocorrência de mentoria.
- [x] **Step 2: Textos de privacidade** — Run: `grep -rni "privad" W/src W/CLAUDE.md` — Expected: só textos que não afirmam o padrão (ex.: rótulo de perfil privado quando a pessoa desliga tudo).
- [x] **Step 3: Rodar `npm run check` no web** — Expected: verde. Em `dev:mock`, `node scripts/design-prepare/...` via `npm run design:shoot trilha-de-mentor` (ou o nome da tela no `design-screens.ts`) gera a captura sem erro.
- [x] **Step 4: Commit (web)** — `feat: drop mentorship prototype controls and make profiles public by default`

---

### Task 17: Ponta a ponta sem MSW

**Files:**

- Modify: o que a verificação apontar (cada correção num commit próprio, no repo certo, com teste de integração na API quando a falha for da API)
- Modify: `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md` (linha do Plano 4 com o caminho deste plano e "concluído")

- [x] **Step 1: Subir o ambiente** — `docker compose up -d` (portas livres via `POSTGRES_PORT`/`MINIO_PORT` se preciso), `npm run db:migrate`, `npm run db:seed`, `npm run dev` na API e `npm run dev` no web. Expected: `GET http://127.0.0.1:3333/health/ready` 200 e o web em `http://127.0.0.1:5180` sem MSW (nenhum `[MSW]` no console).
- [x] **Step 2: Percorrer os seis fluxos do mapa como Ana e como conta nova** — onboarding e cadastro (conta nova por e-mail); trilha e tarefas (abrir, reprovar, aprovar, segunda etapa); progresso, ranking e álbum; comunidade, salas e mentoria (post, resposta, curtida, bloqueio, entrar em sala ao vivo, lembrete, pedido de selo e decisão pelo admin via `POST /admin/...`); IA e plano (currículo PDF e texto, limite grátis, assinar com `4242`, recusa com `0002`, cancelar e desfazer, entrevista completa); conta (avatar, privacidade, notificações, excluir). Expected: nenhum erro de schema zod no console, nenhuma tela vazia por dado que a API não manda, nenhum 500 no log da API.
- [x] **Step 3: Capturas** — `node scripts/shoot-route.ts <rota> <png>` nas rotas principais contra a API real. Expected: telas com dados do seed.
- [x] **Step 4: Rodar `npm run check` na API e no web** — Expected: verde nos dois.
- [x] **Step 5: Roadmap com o Plano 4 concluído e commit (API)** — `docs: close plan 4 on the roadmap`
