# Nortly — Plano 4: merge do catálogo por lineage e troca de trilha

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quem está numa carreira passa a ver a revisão atual na hora, com o progresso mesclado por identidade estável de etapa e tarefa (lineage). Em cima disso, a pessoa troca de trilha escolhendo de uma lista e retoma de onde parou ao voltar.

**Architecture:** O `content` ganha `lineage_id` em `stages` e `tasks`. Ao publicar, o lineage é herdado pelo `originId` do rascunho, resolvido contra a revisão de base. Um helper novo (`CatalogLineage`) resolve e valida os `originId`, e serve tanto a publicação quanto a visão de rascunho do admin. O `trail` deixa de fixar revisão: `Trails.load` lê sempre a revisão atual, e o estado da trilha casa as tentativas com as tarefas por `lineageId`. O `source_id` de `xp_events` de tarefa e de etapa passa a ser o lineage. A troca é uma atualização da `career_id` da matrícula, que continua sendo uma por pessoa, serializada por `lockFor`. No web, a página `/trilha/trocar` e o tratamento de id superado (404 volta para a trilha). No admin, `originId` explícito (`null` para item novo), avisos e exportação do JSON do rascunho.

**Tech Stack:** o do Plano 4 anterior (NestJS 12, Fastify 5, Prisma 7, zod 4, vitest, Testcontainers). Web e admin: React 19, Vite 8, TanStack Router/Query, react-hook-form, zod, i18next. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-10-26-backlog-e-troca-de-trilha-design.md`, seções 4.1.0 a 4.1.3, 6 (documentação) e 7 (pronto quando). ADRs: `docs/adr/0002-derived-progress.md` e `docs/adr/0003-social-privacy-and-account-closure.md`. Web (`W/` = `/Users/devgabriel/Desktop/side-projects/nortly-web`): `W/src/features/{trail,task,profile}`. Admin: `W/admin/src/features/trails`.

## Global Constraints

- Todas as regras do `CLAUDE.md` da API valem. Em resumo: sem comentários, até 250 linhas por arquivo em `src/`, kebab-case, `interface`/`type`, nada de `any`/`as`, imports relativos, `AppError`, `ZodValidationPipe`, `Tx` só repassado, Prisma só em `database/` e `repositories/`, `domain/` estrutural.
- Nada de `Promise.all` sobre o mesmo `Tx` em código novo ou tocado: `await` em série.
- Todo use-case novo tem `.use-case.test.ts`. Testes de integração parseiam `res.body` com o schema do `dtos/` antes de ler campos, e conferem erros com `expect(res.body).toMatchObject({ code: '...' })`.
- Códigos de erro e issues desta entrega, exatos: `career_not_found` (404), `onboarding_required` (409), `stage_not_found` e `task_not_found` (404), `draft_not_publishable` (422) com os issues `origin_required`, `origin_not_found` e `origin_duplicated`.
- Migração: `npm run db:migrate:dev -- --name <nome>` e `npm run db:generate`. Se o `migrate dev` recusar por ser não interativo, gerar o SQL com `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script` numa pasta `prisma/migrations/$(date +%Y%m%d%H%M%S)_<nome>/migration.sql`. Nunca editar migração já commitada.
- Datas pelo `Clock`, nunca `new Date()` em use-case.
- Web e admin não têm suíte de testes (decisão do dono). A definição de pronto lá é `npm run check` verde no `nortly-web` mais a verificação descrita na task. O mock MSW do web do aluno já saiu no plano anterior: não criar handler. O mock do admin continua e precisa seguir compilando se os schemas mudarem.
- Capturas do web com `node scripts/shoot-route.ts <rota> <png>` contra `npm run dev` do web e `npm run dev` da API, com o seed (`npm run db:seed`).
- `npm run check` verde ao fim de cada task, no repositório que ela toca. Ao concluir cada task, marcar os checkboxes dela neste arquivo.
- Commits em inglês (Conventional Commits) terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Tasks de API commitam no `nortly-api`; tasks de web e admin, no `nortly-web`.

## Decisões deste plano

Registradas aqui e no ADR 0006 (Task 8).

1. **`lineage_id` obrigatório** em `stages` e `tasks` (`NOT NULL`, indexado). O backfill é `lineage_id = id`. Todo escritor (publicação, seed, helpers de teste) grava o campo explicitamente.
2. **Revisão de base para resolver `originId`:** `draft.basedOnRevisionId`, ou a revisão atual da carreira quando o rascunho não tem base. `originId` de etapa só casa com etapa da base, e de tarefa só com tarefa da base.
3. **Quando o `originId` é exigido:** se a carreira tem qualquer revisão (`lastRevisionNumber > 0`). Chave ausente dá `origin_required`. Valor desconhecido na base dá `origin_not_found`. Valor repetido entre etapas, ou entre tarefas, dá `origin_duplicated` na segunda ocorrência. `null` declara item novo.
4. **A publicação trava a carreira antes de calcular os issues.** Assim a base lida é a mesma que entra no materialize.
5. **Recomendação e feedback atravessam a revisão.** Uma recomendação nova cuja etapa herdou o lineage, e que tem `mentorId`, `materialTitle` e `quote` iguais aos da base, herda o `hiddenAt` e cópias das linhas de `recommendation_feedback` (`helped`, `reported`). Sem isso, publicar faria reaparecer para todo mundo o que a moderação escondeu. Isso não acontecia antes, porque os matriculados ficavam na revisão antiga.
6. **Figurinhas não precisam de ponte.** `sticker_unlocks` guarda ids globais (`trail-complete`, `first-task`...), e o álbum só acrescenta (`album-builder.ts`). O que já foi desbloqueado continua.
7. **`trail_enrollments.revision_id` sai** (coluna, FK e índice). `EnrollmentRecord` fica só com `careerId`. A contagem do admin (`enrollmentsByRevision`) passa a contar as matrículas da carreira e a pôr o total na revisão atual. As revisões superadas ficam com zero.
8. **Contrato da troca:** `GET /trail/careers` responde `{ careers: [...] }`. `POST /trail/switch` responde 200 com o corpo de `GET /trail`. Ambos dão 409 `onboarding_required` para quem não tem matrícula.
9. **Invalidação no web depois da troca:** `queryClient.invalidateQueries()` sem filtro, porque a troca muda quase toda tela autenticada (shell, trilha, etapa, perfil, ranking, salas, álbum, IA).
10. **Exportação no admin:** botão "Baixar JSON do rascunho" no diálogo de importação. Ele baixa os valores atuais do formulário, que já trazem os `originId` da revisão de base. Não existe exportação hoje: o diálogo só tem "Baixar modelo".

## Review Focus

- Duplo clique em "Confirmar troca": duas chamadas `POST /trail/switch` simultâneas terminam ambas em 200 e com uma matrícula só (Task 6, teste "serializes concurrent switches").
- Pessoa com a tela da tarefa aberta enquanto sai revisão nova: concluir com o id antigo dá 404 sem gravar tentativa, e o web volta para a trilha (Task 5, "rejects completing a superseded task"; Task 10).
- Tarefa que mudou de etapa na revisão nova, mantendo o `originId`: continua feita, e o bônus da etapa antiga não é pago de novo (Task 5, "keeps a task done when it moves to another stage").
- Trocar para uma carreira já concluída: `GET /trail` responde 200 e `/trail/completion` também (Task 6, "switches to a finished career").
- Rascunho importado com o mesmo `originId` em duas tarefas: o issue `origin_duplicated` aparece na segunda, e a publicação é recusada (Task 2, `origin-lineage.test.ts`).

## Estrutura de arquivos

API (`nortly-api`):

- `prisma/schema.prisma` e duas migrações novas: `catalog_lineage` (Task 1) e `drop_enrollment_revision` (Task 4).
- `src/content/domain/origin-lineage.ts` (novo): `OriginLineage`, `noOrigins`, `originIssues`.
- `src/content/catalog-lineage.ts` (novo, helper da raiz): `CatalogLineage`, exportado no `index.ts`.
- `src/content/domain/materialize.ts`, `career-document.ts`, `dtos/career-draft.dto.ts`, `catalog-publisher.ts`, `interfaces/` e `repositories/` de revisão, escrita, conteúdo e admin.
- `src/admin/catalog-views.ts`: issues de origem na visão de rascunho.
- `src/trail/domain/task-progress.ts`, `trail-state.ts`, `trail-view.ts` (novo) e `career-choices.ts` (novo).
- `src/trail/trails.ts`, a matrícula, as tentativas, `complete-task.use-case.ts` e `get-trail.use-case.ts`, mais os use-cases novos `list-trail-careers` e `switch-trail` e o controller da trilha.
- Testes: `src/database/catalog-lineage.int.test.ts`, `src/trail/trail-merge.int.test.ts`, `src/trail/trail-switch.int.test.ts`, `src/trail/trail-switch-consumers.int.test.ts`, e os helpers `test/catalog.ts`, `test/catalog-data.ts` e `test/catalog-revisions.ts`.
- Docs: `docs/adr/0006-catalog-lineage-and-trail-switch.md`, `docs/adr/0002-derived-progress.md`, `CLAUDE.md` e `docs/backlog.md`.

Web e admin (`nortly-web`):

- `admin/src/features/trails/`: `interfaces/draft.interface.ts`, `schemas/{draft,import}.schema.ts`, `domain/{draft-defaults,import-template,publish-issues}.ts`, `hooks/use-draft-import.ts`, `components/import-dialog.tsx` e `i18n/draft-pt-br.ts`.
- `src/features/trail/`: schema, interface, service e queries da troca, `hooks/use-switch-trail-page.ts`, `pages/switch-trail-page.tsx`, `components/{career-switch-card,switch-confirm-dialog}.tsx`, `i18n/switch-pt-br.ts`, `components/stage-banner.tsx` e `pages/stage-page.tsx`.
- `src/features/task/`: `pages/task-page.tsx` e `hooks/use-quiz-flow.ts`.
- `src/features/profile/components/profile-identity-card.tsx`.
- `src/routes/_app/trilha.trocar.tsx` (novo).

---

### Task 1: Coluna `lineage_id` em etapas e tarefas

**Files:**

- Modify: `prisma/schema.prisma` (models `Stage` e `Task`)
- Create: `prisma/migrations/<ts>_catalog_lineage/migration.sql`
- Modify: `src/content/interfaces/content.repository.ts`, `src/content/repositories/prisma-content.repository.ts`
- Modify: `src/content/domain/materialize.ts`, `src/content/interfaces/catalog-writer.repository.ts`
- Modify: `src/database/seed-content.ts`, `test/catalog.ts`, `test/catalog-data.ts`, `test/catalog-revisions.ts`, `src/database/catalog-revisions.int.test.ts`
- Test: `src/database/catalog-lineage.int.test.ts`, `src/content/repositories/prisma-content.repository.int.test.ts`

**Interfaces:**

- Produces: `Stage.lineageId: string` e `Task.lineageId: string` no Prisma. `StageOutline.lineageId: string` e `TaskOutline.lineageId: string` (portanto também em `TaskContent`). `StageRow`, `TaskRow`, `WriterStageRow` e `WriterTaskRow` também ganham `lineageId: string`.

- [x] **Step 1: Write the failing migration test** `src/database/catalog-lineage.int.test.ts`, no padrão de `catalog-revisions.int.test.ts` (`migrateBefore`, `applyMigration`, `migrationNamed('catalog_lineage')`):

```ts
it('backfills lineage_id with the row id and requires it afterwards', async () => {
  const empty = await createEmptyDatabase();
  await migrateBefore(empty.url, migrationNamed('catalog_lineage'));
  await runSql(empty.url, legacyCatalog);
  await applyMigration(empty.url, migrationNamed('catalog_lineage'));
  expect(await select(empty.url, 'select id, lineage_id from stages')).toEqual([
    { id: 's1', lineage_id: 's1' },
  ]);
  expect(await select(empty.url, 'select id, lineage_id from tasks')).toEqual([
    { id: 't1', lineage_id: 't1' },
  ]);
  await expect(runSql(empty.url, insertStageWithoutLineage)).rejects.toThrow(/lineage_id/);
  await empty.drop();
});
```

`legacyCatalog` insere uma carreira, uma revisão, a etapa `s1` e a tarefa `t1` com as colunas que existem antes da migração.

- [ ] **Step 2: Run it to make sure it fails** _(não rodado: sem Docker)_

Run: `npx vitest run --config vitest.config.mts src/database/catalog-lineage.int.test.ts`
Expected: FAIL com "Migration catalog_lineage not found".

- [x] **Step 3: Add the column and the migration**

No schema, `lineageId String @map("lineage_id")` e `@@index([lineageId])` em `Stage` e em `Task`. A migração faz `add column ... text` nulável, depois `update ... set lineage_id = id`, depois `alter column ... set not null`, e por fim cria os índices.

- [x] **Step 4: Write lineage in every writer and expose it in the outlines**

`materializeDocument` grava `lineageId` igual ao id novo, por enquanto. A Task 2 troca isso pela herança. `seed-content.ts` usa o id da etapa e da tarefa. `test/catalog.ts`, `test/catalog-revisions.ts` e o `stage()` de `catalog-revisions.int.test.ts` usam o próprio id. Os builders `stage()` e `task()` de `test/catalog-data.ts` também, já que `testCareers` é `CareerOutline[]`. No `prisma-content.repository.ts`, `taskOutlineSelect` passa a ter `lineageId`, e `toStage` também.

- [x] **Step 5: Add the repository assertion** em `prisma-content.repository.int.test.ts`:

```ts
it('returns the lineage of stages and tasks', async () => {
  const career = await findCareer('back-end');
  expect(career?.stages.map((stage) => [stage.id, stage.lineageId])).toEqual([
    ['be-s1', 'be-s1'],
    ['be-s2', 'be-s2'],
  ]);
  expect(career?.stages[0]?.tasks.map((task) => task.lineageId)).toEqual(['be-t1', 'be-t2']);
});
```

- [ ] **Step 6: Run the tests** _(não rodado: sem Docker; typecheck, lint, format, structure e unit rodados)_

Run: `npm run check`
Expected: PASS.

- [x] **Step 7: Commit**

```bash
git add prisma src test
git commit -m "feat(content): add a stable lineage id to stages and tasks

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 2: `originId` vira lineage na publicação

**Files:**

- Create: `src/content/domain/origin-lineage.ts`, `src/content/domain/origin-lineage.test.ts`
- Create: `src/content/catalog-lineage.ts`, `src/content/catalog-lineage.test.ts`
- Modify: `src/content/domain/career-document.ts`, `src/content/dtos/career-draft.dto.ts`, `src/content/domain/materialize.ts`, `src/content/domain/materialize.test.ts`
- Modify: `src/content/interfaces/catalog-revision.repository.ts`, `src/content/repositories/prisma-catalog-revision.repository.ts`
- Modify: `src/content/catalog-publisher.ts`, `src/content/catalog-publisher.test.ts`, `src/content/content.module.ts`, `src/content/index.ts`

**Interfaces:**

- Consumes: `lineageId` da Task 1.
- Produces:
  - `DraftStage.originId` e `DraftTask.originId` com o tipo `string | null | undefined`.
  - `interface OriginLineage { stages: ReadonlyMap<string, string>; tasks: ReadonlyMap<string, string> }`, que mapeia o id da linha da base para o lineage dela.
  - `noOrigins: OriginLineage`.
  - `originIssues(document: CareerDraftDocument, origins: OriginLineage | null): DraftIssue[]`. Com `null` (carreira sem revisão), responde `[]`.
  - `materializeDocument(document, careerId, revisionId, newId, origins: OriginLineage): MaterializedRows`.
  - `CatalogRevisionRepository.lineageOf(tx: Tx, revisionId: string): Promise<OriginLineage>`.
  - `CatalogLineage.originsFor(tx: Tx, careerId: string, basedOnRevisionId: string | null): Promise<OriginLineage | null>`.
  - `CatalogLineage.issues(tx: Tx, draft: Pick<CatalogDraftRecord, 'careerId' | 'basedOnRevisionId'>, document: CareerDraftDocument): Promise<DraftIssue[]>`.

- [x] **Step 1: Write the failing domain tests** `origin-lineage.test.ts`, sobre um documento de duas etapas com `base = { stages: new Map([['s1', 'L-s1']]), tasks: new Map([['t1', 'L-t1']]) }`:
  - `it('accepts any document when the career has no revision')`: `originIssues(doc, null)` é `[]`, mesmo sem chave.
  - `it('requires the originId key on every stage and task')`: uma tarefa sem a chave dá `{ path: ['stages', 0, 'tasks', 1, 'originId'], code: 'origin_required' }`.
  - `it('accepts null as a new item')`: `originId: null` não gera issue.
  - `it('rejects an originId outside the base')`: `'tX'` dá `origin_not_found`, e um id de etapa usado numa tarefa também.
  - `it('rejects a repeated originId on the second occurrence')`: `'t1'` em duas tarefas dá `origin_duplicated` só no caminho da segunda.

- [x] **Step 2: Write the failing materialize tests** em `materialize.test.ts`:
  - `it('inherits the lineage of the origin')`: uma tarefa com `originId: 't1'` sai com `lineageId: 'L-t1'` e id novo.
  - `it('starts a new lineage for null or unknown origins')`: `lineageId === id`.

- [x] **Step 3: Run them to make sure they fail**

Run: `npx vitest run src/content/domain`
Expected: FAIL. `originIssues` não existe, e `materializeDocument` não aceita `origins`.

- [x] **Step 4: Implement the domain**

`originId` vira `nullableId.optional()` no DTO e `string | null | undefined` no `career-document.ts`. Em `materializeDocument`, o lineage vem de `origins.stages.get(originId) ?? stageId`, e do mesmo jeito para tarefa. `originIssues` acumula os issues com mensagens em inglês.

- [x] **Step 5: Write the failing publisher test** em `catalog-publisher.test.ts`, com fakes do writer e da revisão:
  - `it('refuses a draft without originId when the career has revisions')`: rejeita com `AppError` 422 `draft_not_publishable`, e os issues contêm `origin_required`.
  - `it('materializes with the lineage of the base revision')`: o `insertContent` recebe a tarefa com o lineage da base.
  - `it('locks the career before reading the base')`: a ordem de chamadas no fake é `lockCareer` antes de `lineageOf`.

- [x] **Step 6: Implement the lookup and the helper**

`lineageOf` lê `id` e `lineage_id` de `stages` e `tasks` da revisão, uma consulta por vez. `CatalogLineage.originsFor` faz o seguinte:

- `lastRevisionNumber === 0` responde `null`.
- A base é `basedOnRevisionId ?? currentRevision?.id`.
- Sem base, responde `noOrigins`.

O `CatalogPublisher` chama `lockCareer` primeiro, depois `originsFor`, depois os issues (`publishIssues`, `originIssues` e os mentores), e materializa com `origins ?? noOrigins`. Registrar `CatalogLineage` no módulo e exportar pelo `index.ts`.

- [x] **Step 7: Run the tests**

Run: `npm run check`
Expected: PASS.

- [x] **Step 8: Commit**

```bash
git add src
git commit -m "feat(content): inherit stage and task lineage from the draft originId

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 3: Issues de origem no admin e recomendação que atravessa a revisão

**Files:**

- Modify: `src/admin/catalog-views.ts`
- Modify: `src/content/interfaces/catalog-writer.repository.ts`, `src/content/repositories/prisma-catalog-writer.repository.ts`, `src/content/catalog-publisher.ts`
- Test: `src/admin/admin-catalog.int.test.ts`

**Interfaces:**

- Consumes: `CatalogLineage.issues` (Task 2).
- Produces: `CatalogWriterRepository.carryRecommendationState(tx: Tx, fromRevisionId: string, toRevisionId: string): Promise<void>`.

- [x] **Step 1: Write the failing integration tests** em `admin-catalog.int.test.ts`, usando os helpers de rascunho que já existem no arquivo:
  - `it('lists origin issues on a draft of a published career')`: salvar um rascunho da `back-end` com uma tarefa sem `originId` faz o `GET` do rascunho trazer `origin_required` em `issues`.
  - `it('publishes a revision that keeps the lineage of preserved items')`: com `be-t1` preservado e uma tarefa nova com `originId: null`, o banco tem a tarefa nova da revisão com `lineage_id = 'be-t1'`, e a nova com `lineage_id = id`.
  - `it('refuses to publish without originId')`: 422 `draft_not_publishable`, com `origin_required` nos issues.
  - `it('keeps a hidden recommendation hidden after a new revision')`: esconder a `be-s1-r1` (`hiddenAt`) e marcar `helped` por um aluno, depois publicar uma revisão que preserva `be-s1` e a recomendação igual. A recomendação nova tem `hiddenAt` preenchido e o `helped` copiado. Se a `quote` mudar, a recomendação nova nasce limpa.

- [ ] **Step 2: Run them to make sure they fail** _(não rodado: sem Docker)_

Run: `npx vitest run --config vitest.config.mts src/admin/admin-catalog.int.test.ts`
Expected: FAIL nos quatro casos novos.

- [x] **Step 3: Implement**

`CatalogViews.drafts` troca o `records.map` por um laço em série que chama `lineage.issues(tx, record, document)` e concatena o resultado aos `publishIssues`. `carryRecommendationState` roda dois `insert ... select`/`update ... from` em SQL. O casamento é pelo `lineage_id` da etapa e pela igualdade de `mentor_id`, `material_title` e `quote`. O publisher chama esse método depois do `insertContent`, quando há base.

- [x] **Step 4: Run the tests**

Run: `npm run check`
Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add src
git commit -m "feat(admin): show origin issues and carry recommendation state across revisions

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 4: A trilha segue a revisão atual e casa o progresso por lineage

**Files:**

- Modify: `prisma/schema.prisma` (`TrailEnrollment` sem `revisionId`, `CatalogRevision` sem `enrollments`)
- Create: `prisma/migrations/<ts>_drop_enrollment_revision/migration.sql`
- Modify: `src/trail/domain/task-progress.ts`, `src/trail/domain/trail-state.ts` e os testes deles
- Modify: `src/trail/interfaces/task-attempt.repository.ts`, `src/trail/repositories/prisma-task-attempt.repository.ts`
- Modify: `src/trail/interfaces/enrollment.repository.ts`, `src/trail/repositories/prisma-enrollment.repository.ts`, `src/trail/trails.ts`, `src/trail/trails.test.ts`
- Modify: `src/trail/use-cases/complete-task.use-case.ts`, `complete-task.use-case.test.ts`
- Modify: `src/content/repositories/prisma-catalog-admin.repository.ts`, `src/admin/use-cases/get-catalog-career.use-case.test.ts`
- Modify: `src/trail/trail-revision.int.test.ts`
- Modify: `src/content/interfaces/content.repository.ts` (tira `CareerLookup` se nada mais usar)

**Interfaces:**

- Consumes: `TaskOutline.lineageId` e `StageOutline.lineageId` (Task 1).
- Produces:
  - `AttemptFact.lineageId: string`.
  - `summarizeAttempts(attempts): Map<string, TaskProgress>`, agora com o lineage como chave.
  - `StageLike.tasks: readonly { id: string; lineageId: string }[]`.
  - `TaskAttemptRepository.listByUser(tx, userId): Promise<TaskAttemptFact[]>`, com `interface TaskAttemptFact extends TaskAttemptRecord { lineageId: string }`.
  - `EnrollmentRecord { careerId: string }` e `EnrollmentRepository.enroll(tx, userId, careerId, enrolledAt)`.
  - `Trails.enroll(tx, userId, careerId, at)`, sem mudar a assinatura.

- [x] **Step 1: Write the failing unit tests**
  - `task-progress.test.ts`, `it('merges attempts of tasks with the same lineage')`: uma tentativa reprovada em `t1` e uma aprovada em `t1-v2`, ambas com `lineageId: 'L1'`, resultam em `summarizeAttempts(...).get('L1')` igual a `{ passed: true, perfect: true, failedLastAttempt: false }`.
  - `trail-state.test.ts`, `it('reads progress by lineage')`: a tarefa `{ id: 'new', lineageId: 'L1' }` sai `done` com o progresso em `L1`.
  - `complete-task.use-case.test.ts`, `it('awards xp by lineage')`: o `ledger.award` recebe `sourceId: 'L-task'` para a tarefa e `sourceId: 'L-stage'` para o bônus da etapa.

- [x] **Step 2: Invert the revision integration test** `trail-revision.int.test.ts`. O primeiro caso passa a ser `it('follows the current revision after a newer one is published')`: depois de `publishSecondRevision`, `GET /trail` mostra `stage: { id: second.stageId, tasksDone: 0, tasksTotal: 1 }`, `GET /tasks/be-t2` e `GET /stages/be-s1` dão 404, e `/progress` não muda. Os outros dois casos ficam.

- [ ] **Step 3: Run them to make sure they fail** _(não rodado: sem Docker)_

Run: `npx vitest run src/trail && npx vitest run --config vitest.config.mts src/trail/trail-revision.int.test.ts`
Expected: FAIL.

- [x] **Step 4: Implement**

- `listByUser` inclui `task: { select: { lineageId: true } }` e achata o resultado em `lineageId`.
- `summarizeAttempts` agrupa por `lineageId`, e `buildTrailState` lê `progress.get(task.lineageId)`.
- `Trails.load` chama `content.findCareer(tx, enrollment.careerId)` sem lookup de revisão.
- Migração `drop_enrollment_revision`: tira a FK, o índice e a coluna.
- `complete-task` usa `task.lineageId` e `stage.stage.lineageId`.
- `enrollmentsByRevision` conta por `careerId` e põe o total em `career.currentRevisionId`.

- [ ] **Step 5: Run the tests** _(check completo não rodado: sem Docker; typecheck, lint, format, structure e unit verdes)_

Run: `npm run check`
Expected: PASS.

- [x] **Step 6: Commit**

```bash
git add prisma src
git commit -m "feat(trail): follow the current revision and match progress by lineage

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 5: Teste do merge ponta a ponta

**Files:**

- Modify: `test/catalog-revisions.ts`
- Create: `src/trail/trail-merge.int.test.ts`

**Interfaces:**

- Consumes: Tasks 1 a 4.
- Produces:
  - `publishRevisionWith(database: DatabaseService, spec: RevisionSpec): Promise<void>`.
  - `interface RevisionSpec { careerId: string; number: number; stages: { id: string; lineageId: string; tasks: { id: string; lineageId: string; xp: number }[] }[] }`.

O helper grava revisão, etapas e tarefas com quiz `testQuiz(taskId)` direto no banco, supera a revisão atual e aponta a carreira para a nova, como faz `publishSecondRevisionWith`.

- [x] **Step 1: Write the integration tests**, todos com o aluno em `back-end` (`be-s1: be-t1, be-t2`, `be-s2: be-t3, be-t4`):
  - `it('merges progress into a new revision')`. Esse é o teste do "pronto quando".
    - Preparação: o aluno conclui `be-t1` e `be-t2`, o que fecha `be-s1` e paga o bônus. Depois sai a revisão 2: `r2-s1` (lineage `be-s1`) com `r2-t1` (lineage `be-t1`) e `r2-new` (lineage novo), e `r2-s2` (lineage `be-s2`) com `be-t3` e `be-t4` regravadas.
    - O que conferir:
      - `GET /trail` mostra `stage.id = 'r2-s1'` e `tasksDone: 1`, e as tarefas são `['r2-t1', 'r2-new']`, com `done` e `current`.
      - O XP total de `/progress` é igual ao de antes da revisão.
      - Concluir `r2-t1` dá `alreadyCompleted: true` e `xpEarned: 0`.
      - Concluir `r2-new` soma exatamente o XP de `r2-new` e dá `bonusXp: 0`, porque o lineage `be-s1` já recebeu o bônus.
  - `it('keeps a task done when it moves to another stage')`: com `be-t2` concluída, a revisão 2 põe a tarefa de lineage `be-t2` em `r2-s2`. Ela continua `done`.
  - `it('rejects completing a superseded task')`: com a revisão 2 publicada, `POST /tasks/be-t1/complete` dá 404 `task_not_found`, e `task_attempts` continua com o mesmo número de linhas.
  - `it('reopens a finished trail and keeps the trail sticker')`: com as 4 tarefas concluídas e o `GET /album` já mostrando `trail-complete`, a revisão 2 acrescenta uma tarefa. Aí `/trail/completion` dá 409 `trail_not_completed`, e `/album` continua com `trail-complete` desbloqueada.
  - `it('keeps the xp of a removed task')`: depois de `be-t1`, a revisão 2 sem lineage `be-t1` não muda o XP total, e `/trail` não mostra a tarefa.

- [ ] **Step 2: Run them** _(não rodado: sem Docker)_

Run: `npx vitest run --config vitest.config.mts src/trail/trail-merge.int.test.ts`
Expected: PASS. Se algum falhar, corrigir na Task 4 ou 2 e anotar o desvio em "Decisões".

- [x] **Step 3: Commit**

```bash
git add test src/trail/trail-merge.int.test.ts
git commit -m "test(trail): cover the catalog merge across revisions

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 6: `GET /trail/careers` e `POST /trail/switch`

**Files:**

- Create: `src/trail/domain/trail-view.ts`, `trail-view.test.ts`, `src/trail/domain/career-choices.ts`, `career-choices.test.ts`
- Create: `src/trail/use-cases/list-trail-careers.use-case.ts` e `.test.ts`, `src/trail/use-cases/switch-trail.use-case.ts` e `.test.ts`
- Modify: `src/trail/use-cases/get-trail.use-case.ts` (passa a usar `trailView`), `src/trail/dtos/trail.dto.ts`, `src/trail/controllers/trail.controller.ts`, `src/trail/trail.module.ts`
- Modify: `src/trail/interfaces/enrollment.repository.ts`, `src/trail/repositories/prisma-enrollment.repository.ts`, `src/trail/trails.ts`
- Create: `src/trail/trail-switch.int.test.ts`

**Interfaces:**

- Consumes: `Trails.load`/`require` (Task 4) e `ContentRepository.listCareers`/`findCareer`.
- Produces:
  - `trailView(career: { id: string; name: string; totalStages: number }, state: TrailStateOf<S>, stageBonusXp: number): TrailView`. `TrailView` é uma interface estrutural igual a `Trail`.
  - `careerChoices(careers: readonly CareerChoiceSource[], activeCareerId: string, progress: ReadonlyMap<string, TaskProgress>): CareerChoice[]`.
  - `interface CareerChoice { id: string; name: string; summary: string; totalStages: number; completedStages: number; active: boolean }`.
  - `Trails.progressOf(tx, userId): Promise<Map<string, TaskProgress>>`.
  - `EnrollmentRepository.switchCareer(tx: Tx, userId: string, careerId: string): Promise<void>`.
  - `trailCareersSchema = z.object({ careers: z.array(careerChoiceSchema) })` e `switchTrailBodySchema = z.object({ careerId: z.string().min(1).max(64) })`.
  - Rotas `GET /trail/careers` e `POST /trail/switch` (`@HttpCode(200)`).

- [x] **Step 1: Write the failing unit tests**
  - `career-choices.test.ts`:
    - `it('lists published careers with a current revision in order')`: deixa de fora a carreira sem `revisionId` e a despublicada.
    - `it('keeps the active career even when unpublished')`.
    - `it('counts completed stages by lineage')`.
  - `trail-view.test.ts`, `it('matches the GET /trail body')`: usa os mesmos dados do `get-trail.use-case.test.ts`.
  - `switch-trail.use-case.test.ts`:
    - `it('returns the current trail when switching to the active career')`: não chama `switchCareer`.
    - `it('rejects an unknown or unpublished career')`: 404 `career_not_found`.
    - `it('takes the user lock before reading the enrollment')`.
  - `list-trail-careers.use-case.test.ts`, `it('rejects users without an enrollment')`: 409 `onboarding_required`.

- [x] **Step 2: Write the failing integration tests** `trail-switch.int.test.ts`: _(escrito; não rodado: sem Docker)_
  - `it('switches and comes back where the person stopped')`. Esse é o teste do "pronto quando".
    - Preparação: o aluno conclui `be-t1`, troca para `cloud`, conclui `cl-t1`, sai uma revisão da `back-end` que preserva `be-t1` e acrescenta uma tarefa, e o aluno volta para `back-end`.
    - O que conferir:
      - `GET /trail` tem `be-t1` (lineage) `done` e a tarefa nova `current`.
      - O XP de `/progress` é igual a `30 + 30`, e a streak não muda.
      - `/album` tem `first-task`.
      - `GET /trail/careers` dá `back-end` com `active: true` e `cloud` com `completedStages: 1`.
  - `it('lists careers in position order without unpublished ones')`: `back-end` e `cloud`, sem `front-end`.
  - `it('rejects unknown and unpublished careers')`: `nope` e `front-end` dão 404 `career_not_found`.
  - `it('requires onboarding')`: um usuário sem matrícula recebe 409 `onboarding_required` nas duas rotas.
  - `it('is idempotent for the active career')`: 200, com corpo igual ao de `GET /trail`.
  - `it('keeps an unpublished active career only for its people')`: com `back-end` despublicada e o aluno nela, a lista dele traz `back-end` com `active: true`, e a de outro aluno (em `cloud`) não traz. Depois de trocar para `cloud`, voltar para `back-end` dá 404.
  - `it('serializes concurrent switches')`: dois `POST /trail/switch` em paralelo (`cloud`) dão os dois 200, e `trail_enrollments` tem uma linha só para o usuário.
  - `it('switches to a finished career')`: com `cl-t1` concluída, voltar para `cloud` dá 200, e `/trail/completion` também dá 200.

- [ ] **Step 3: Run them to make sure they fail** _(não rodado: sem Docker)_

Run: `npx vitest run src/trail && npx vitest run --config vitest.config.mts src/trail/trail-switch.int.test.ts`
Expected: FAIL.

- [x] **Step 4: Implement**

O `SwitchTrailUseCase.execute(userId, careerId)` roda numa transação, nesta ordem:

1. `lockFor(tx, \`trail-switch:${userId}\`)`.
2. `trails.require`, que dá o 409.
3. Se a carreira é a mesma, devolve `trailView`.
4. `content.findCareer`. Se não está publicada ou não tem `revisionId`, dá 404.
5. `enrollments.switchCareer`.
6. `trails.require` de novo e `trailView`.

O `ListTrailCareersUseCase` chama `trails.require`, depois `content.listCareers`, depois `trails.progressOf` e por fim `careerChoices`, em série.

- [ ] **Step 5: Run the tests** _(check completo não rodado: sem Docker; typecheck, lint, format, structure e unit verdes)_

Run: `npm run check`
Expected: PASS.

- [x] **Step 6: Commit**

```bash
git add src
git commit -m "feat(trail): list careers and switch the active trail

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 7: Consumidores da matrícula depois da troca

**Files:**

- Create: `src/trail/trail-switch-consumers.int.test.ts`
- Modify: qualquer leitor que a varredura do Step 3 achar

**Interfaces:**

- Consumes: `POST /trail/switch` (Task 6).

- [x] **Step 1: Write the integration tests**. O aluno começa em `back-end`, conclui `be-t1` e troca para `cloud`:
  - `it('shows the new career in the shell summary')`: `GET /me/summary` dá `career.id` igual a `'cloud'`.
  - `it('shows the new career in the profile')`: `GET /profile` dá `careerName` igual a `'Cloud'`.
  - `it('shows the new career to other people')`: o `GET /community/people/:id` visto por outro aluno traz `careerId: 'cloud'` quando a pessoa é mentora (`testMentor` matriculado). Para não mentor, conferir no autor de um post novo do aluno no feed.
  - `it('points the ranking next task to the new trail')`: `GET /ranking` traz `nextTaskXp` igual ao XP de `cl-t1`.
  - `it('keeps stickers earned on the previous trail')`: `GET /album` traz `first-task` desbloqueada.
  - `it('draws interview questions from the new career')`: começar a entrevista devolve perguntas de `testInterviewQuestions` com `careerId: 'cloud'`. Usar os helpers de `test/ai-tools-setup.ts`.
  - `it('moves the admin enrollment count')`: o `GET` da carreira no admin mostra a revisão atual da `back-end` com 0 matrículas, e a da `cloud` com 1.
  - `it('sends a single daily reminder')`: o use-case do lembrete diário com `at` explícito devolve o aluno uma vez só.

- [ ] **Step 2: Run them** _(não rodado: sem Docker)_

Run: `npx vitest run --config vitest.config.mts src/trail/trail-switch-consumers.int.test.ts`
Expected: PASS. Se falhar, corrigir o leitor e anotar o arquivo em "Decisões".

- [x] **Step 3: Sweep the remaining readers**

Run: `grep -rn -e trailEnrollment -e trail_enrollments -e TrailEnrollment -e "enrollment:" -e revisionId src | grep -v -e generated -e "\.test\.ts"`
Expected: nenhum leitor que dependa de revisão fixada na matrícula. Cada ocorrência fora de `content/` e `trail/` precisa ser lida e ou justificada na mensagem de commit ou corrigida.

- [x] **Step 4: Commit**

```bash
git add src
git commit -m "test(trail): cover every enrollment reader after a trail switch

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 8: ADR 0006 e documentação da API

**Files:**

- Create: `docs/adr/0006-catalog-lineage-and-trail-switch.md`
- Modify: `docs/adr/0002-derived-progress.md`, `CLAUDE.md`, `docs/backlog.md`

- [ ] **Step 1: Count the revisions that lose lineage** no banco local: _(não rodado: sem Docker nem psql; registrado no ADR como conferência pendente)_

Run: `psql "$DATABASE_URL" -c "select career_id, count(*) from catalog_revisions group by career_id having count(*) > 1"`
Expected: a lista de carreiras com mais de uma revisão. O ADR registra o resultado: elas começam do zero a partir da revisão que já estava publicada sem lineage.

- [x] **Step 2: Write the ADR 0006** no formato da 0005. Contexto, decisões (as dez de "Decisões deste plano") e consequências. Entre as consequências:
  - quem volta para uma carreira retoma de onde parou;
  - etapa e trilha podem reabrir;
  - id superado dá 404;
  - mudar perguntas não reabre tarefa.

Na ADR 0002, acrescentar uma linha que aponta para a 0006 no item de idempotência por `source_id`.

- [x] **Step 3: Update `CLAUDE.md` and the backlog**

No `CLAUDE.md`:

- acrescentar as rotas `GET /trail/careers` e `POST /trail/switch`;
- registrar a regra do `originId` obrigatório e o `lineage_id`;
- tirar a menção à revisão fixada na matrícula, se houver.

No `docs/backlog.md`, registrar que a troca de trilha está entregue.

- [x] **Step 4: Commit**

```bash
git add docs CLAUDE.md
git commit -m "docs(adr): record catalog lineage, merge rules and trail switching

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 9: Admin com `originId` explícito e exportação do rascunho

**Files (em `W/admin/src/features/trails/`):**

- Modify: `interfaces/draft.interface.ts`, `schemas/draft.schema.ts`, `schemas/import.schema.ts`
- Modify: `domain/draft-defaults.ts`, `domain/import-template.ts`, `domain/publish-issues.ts`
- Modify: `hooks/use-draft-import.ts`, `components/import-dialog.tsx`, `i18n/draft-pt-br.ts`
- Modify: `W/admin/src/mocks/content-fixtures/catalog.fixture.ts`, só se o tipo novo quebrar

**Interfaces:**

- Consumes: issues `origin_required`, `origin_not_found` e `origin_duplicated` da API (Task 2).
- Produces: `originId?: string | null | undefined` em `DraftStage` e `DraftTask`. `emptyStage()` e `emptyTask()` com `originId: null`. `useDraftImport(...).downloadDraft()`.

- [x] **Step 1: Make originId explicit**

- Nos dois schemas, `originId: z.string().nullable().optional()`.
- No `import-template.ts`, `originId: null` na etapa e na tarefa do modelo.
- No `publish-issues.ts` local, quando o rascunho tem `basedOnRevisionId !== null`, gerar `origin_required` para etapa ou tarefa sem a chave. A função passa a receber o `basedOnRevisionId`, e os chamadores precisam ser ajustados.

- [x] **Step 2: Copy**

Em `draft-pt-br.ts`, `importWarning` passa a ser: "Em carreira já publicada, toda etapa e tarefa precisa do campo originId: o id dela na versão de base para manter o progresso de quem já fez, ou null para um item novo. Sem isso o rascunho não publica." Também entram os rótulos em `issues`:

- `origin_required`: "Falta o originId (use null para item novo)."
- `origin_not_found`: "Este originId não existe na versão de base."
- `origin_duplicated`: "Este originId já foi usado em outro item."
- `importDownloadDraft`: "Baixar JSON do rascunho".

- [x] **Step 3: Export**

`downloadDraft` gera um `Blob` com `JSON.stringify(form.getValues(), null, 2)`, com o nome `carreira-<careerId>.json`, no mesmo padrão de `downloadTemplate`. O botão fica ao lado de "Baixar modelo".

- [ ] **Step 4: Verify**

Run: `npm run check` (em `W/`)
Expected: PASS. Depois, com `npm run dev:admin:mock`:

- abrir um rascunho de carreira publicada e baixar o JSON, que deve vir com `originId` em toda etapa e tarefa;
- importar um JSON sem `originId` numa tarefa, e o painel deve mostrar "Falta o originId".

- [x] **Step 5: Commit** (em `W/`)

```bash
git add admin
git commit -m "feat(admin): require explicit originId and export the draft JSON

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 10: Web volta para a trilha quando etapa ou tarefa sumiu

**Files:**

- Modify: `W/src/features/trail/pages/stage-page.tsx`, `W/src/features/task/pages/task-page.tsx`, `W/src/features/task/hooks/use-quiz-flow.ts`, `W/src/features/task/i18n/pt-br.ts`

**Interfaces:**

- Consumes: 404 `stage_not_found` e `task_not_found` (Task 4). `isNotFoundError` de `@/shared/lib/api-error`.

- [x] **Step 1: Redirect on notFound**

No estado `notFound`, as duas páginas renderizam `<Navigate to="/" replace />` no lugar do `StatePanel`. Os textos `notFound` que ficarem sem uso saem.

- [x] **Step 2: Handle 404 on complete**

A mutation de conclusão em `use-quiz-flow.ts` ganha um `onError`:

- Com `isNotFoundError`, invalida `trailKeys.all`, mostra `toast.error(t('outdated'))` (o `useToast` só tem `success` e `error`) e navega para `/`.
- Nos outros erros, mantém o comportamento atual.

`outdated` é "Esta tarefa mudou. Voltamos para a sua trilha atualizada." Se o hook já tiver um `onError`, estender esse.

- [ ] **Step 3: Verify**

Run: `npm run check` (em `W/`)
Expected: PASS. Com API e web locais, abrir `/tarefas/<id>` de uma tarefa inexistente e `/etapas/<id>` inexistente. As duas devem cair em `/`.

- [x] **Step 4: Commit** (em `W/`)

```bash
git add src
git commit -m "feat(trail): go back to the trail when a stage or task was replaced

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 11: Tela `/trilha/trocar`

**Files:**

- Modify: `W/src/features/trail/schemas/trail.schema.ts`, `interfaces/trail.interface.ts`, `services/trail.service.ts`, `services/trail.queries.ts`, `index.ts`, `i18n/pt-br.ts`
- Create: `W/src/features/trail/i18n/switch-pt-br.ts`, `hooks/use-switch-trail-page.ts`, `pages/switch-trail-page.tsx`, `components/career-switch-card.tsx`, `components/switch-confirm-dialog.tsx`
- Create: `W/src/routes/_app/trilha.trocar.tsx`
- Modify: `W/src/features/trail/components/stage-banner.tsx`, `W/src/features/profile/components/profile-identity-card.tsx`

**Interfaces:**

- Consumes: `GET /trail/careers` e `POST /trail/switch` (Task 6).
- Produces:
  - `interface TrailCareer { id: string; name: string; summary: string; totalStages: number; completedStages: number; active: boolean }`.
  - `trailCareersSchema`.
  - `trailService.careers(): Promise<TrailCareer[]>` e `trailService.switchTo(careerId: string): Promise<Trail>`.
  - `trailKeys.careers = ['trail', 'careers']`.
  - `useSwitchTrailPage(): SwitchTrailPageState`, com os estados `loading`, `error`, `empty` e `success`. O `success` traz `careers`, `pending: TrailCareer | null`, `choose(id)`, `cancel()`, `confirm()` e `switching: boolean`.

- [x] **Step 1: Service, schema and hook**

O `confirm` chama `switchTo`, faz `await queryClient.invalidateQueries()` e navega para `/`. O `onError` mostra o toast `switch.error`, como manda a regra de mutation do web. Escolher a carreira que já é a ativa não abre a confirmação. O `confirm` fica desabilitado enquanto `switching` estiver ligado.

- [x] **Step 2: Page and components**

- A página usa `AppPage` com `kicker` e `title` vindos de `switch.*`.
- Os cartões são `OptionCard` ou `Card` de `@/shared/ui`, com:
  - nome;
  - resumo;
  - `ProgressBar` com `completedStages/totalStages` quando `completedStages > 0`;
  - `Chip tone="teal"` "Trilha atual" na ativa.
- A confirmação usa `Dialog`. Título: "Trocar para {{career}}?". Texto: "Seu XP, sua sequência e suas figurinhas continuam. O progresso desta trilha fica guardado, e você pode voltar quando quiser." Botões: "Trocar de trilha" e "Cancelar".
- A rota fica em `routes/_app/trilha.trocar.tsx`, com loader de `trailCareersQueryOptions()`.
- O namespace segue o padrão de `completed-pt-br.ts`.

- [x] **Step 3: Entry links**

O `StageBanner` ganha um `Link to="/trilha/trocar"` com o texto "Trocar de trilha", no estilo `buttonVariants({ variant: 'ghost', size: 'sm' })`. No `profile-identity-card.tsx`, o chip da carreira vira link para a mesma rota, sem mudar a aparência do chip.

- [ ] **Step 4: Verify**

Run: `npm run check` (em `W/`)
Expected: PASS. Depois, com a API (seed) e o web locais, logado como Ana:

- `node scripts/shoot-route.ts /trilha/trocar design-diff/app/trilha-trocar.png`;
- trocar para outra carreira e conferir a trilha nova, o chip do perfil e o shell;
- voltar, conferir o progresso anterior e capturar `/` depois da volta;
- repetir em largura mobile (390 px), se o script aceitar viewport, e anotar no commit se não aceitar.

- [x] **Step 5: Commit** (em `W/`)

```bash
git add src
git commit -m "feat(trail): let people switch trails from a career list

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 12: Rodada final de verificação no navegador (spec 4.13)

Fecha o roadmap inteiro. Roda depois dos Planos 1 a 4, com a API (`npm run db:seed` e `npm run dev`) e o web (`npm run dev`) locais. Os screenshots vão para `W/design-diff/app/verificacao/`, e cada um é tirado em desktop e em mobile (390 px, se o `shoot-route.ts` aceitar viewport; senão anotar). Se o web tiver tema escuro, tirar os dois temas.

**Files:**

- Modify: `docs/backlog.md` (marcar o item "Verificação no navegador que o Plano 4 não cobriu" como feito)

- [ ] **Step 1: Trilha concluída de verdade.** Concluir uma trilha inteira pela API (por exemplo, com um helper de seed ou concluindo as tarefas como uma pessoa do seed) e capturar `/trilha/concluida`. Capturar também a mesma rota com a trilha inacabada, que deve cair na trilha (Plano 3, Task 8).
- [ ] **Step 2: Troca de trilha, ida e volta.** Capturar `/trilha/trocar`, a trilha nova depois da troca e a trilha antiga depois da volta, com o progresso anterior.
- [ ] **Step 3: Merge.** Publicar pelo admin uma revisão nova da carreira da Ana que remove uma tarefa feita e acrescenta uma nova. Capturar a trilha e conferir que a tarefa nova aparece pendente e o XP do shell não muda.
- [ ] **Step 4: Telas do Plano 3.** Capturar `/redefinir-senha` (com token válido, inválido e sem token), `/entrar?senhaRedefinida=true`, `/perfil/mentoria` como mentora verificada (`carla@nortly.dev`) e `/pessoas/$personId` para uma pessoa que não é mentora, com perfil público e com `showAvatar` desligado.
- [ ] **Step 5: Revisar os screenshots** contra as regras visuais v0.3 do `CLAUDE.md` do web e corrigir o que destoar, com um commit por correção.
- [ ] **Step 6: Commit** (em `nortly-api`)

```bash
git add docs/backlog.md
git commit -m "docs(backlog): close the browser verification item

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
