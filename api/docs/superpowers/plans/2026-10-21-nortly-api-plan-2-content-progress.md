# Nortly API — Plano 2: Conteúdo e progresso

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pôr no ar o núcleo de estudo: catálogo de carreiras no banco, onboarding e cadastro, trilha que avança de verdade, tarefa com quiz, XP, nível, streak, timer, ranking semanal, álbum e `GET /me/summary` parcial, com o seed completo de conteúdo e progresso.

**Architecture:** Novos módulos `content` (catálogo só leitura), `progress` (núcleo: eventos de XP e dias de estudo), `trail` (matrícula, tentativas, etapa e tarefa), `onboarding`, `ranking`, `album` e `shell`, na receita do Plano 1. Todo estado do usuário é derivado de fatos gravados em modo append (tentativas de quiz, eventos de XP, atividades de estudo); nada de contador mutável. A comunicação entre módulos é feita por helpers da raiz exportados no `index.ts` (como o `SessionIssuer`), nunca por repositório de outro módulo.

**Tech Stack:** o do Plano 1 (NestJS 12, Fastify 5, Prisma 7.10.1, zod 4.6.5, vitest 5, Testcontainers). Sem dependência nova.

**Spec:** `docs/superpowers/specs/2026-10-21-nortly-api-design.md` (seções 6 trilha/XP/ranking/figurinhas, 8, 9 itens 1–3, 7, 9, 12). Roadmap: `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md`. Contrato no web (`W/` = `/Users/devgabriel/Desktop/side-projects/nortly-web`): `W/src/features/{onboarding,trail,task,progress,ranking,album,shell}/schemas/*.ts` e `W/src/mocks/{onboarding,trail,stage,task,progress,ranking,album,shell}.handlers.ts`.

## Global Constraints

- Todas as regras do `CLAUDE.md` do repo valem (sem comentários, ≤ 250 linhas em `src/`, kebab-case, `interface`/`type`, sem `any`/`as`, imports relativos, `AppError`, `ZodValidationPipe`, `Tx` repassado, Prisma só em `database/` e `repositories/`).
- Respostas seguem exatamente os schemas zod do web citados em cada task (nomes de campo, nulabilidade, enums). Mensagens de erro em inglês; o web decide pelo `code`.
- Fuso do produto `America/Sao_Paulo` para dia de estudo, semana do ranking e "hoje". Semana: segunda 00:00 a domingo 23:59:59.999 (SP).
- Números do produto só em `src/config/product-rules.ts` (Task 3): `stageCompletedBonusXp: 50`, `streakBonusXp: 100`, `streakBonusEveryDays: 7`, `firstLevelXp: 100`, `levelStepIncreaseXp: 50`, `quizPassingScore: 2`, `timerSecondsForStreak: 900`, `activityWindowDays: 42`, `historyLimit: 50`, `rankingTopSize: 20`, `aiFreeMonthlyLimit: 1`, `aiPaidMonthlyLimit: 10`.
- Ids de conteúdo são slugs estáveis (`back-end`, `servidores-e-apis`, `como-a-web-funciona`); registros criados em uso são `newId()`. Nenhum id de etapa ou tarefa é repetido entre carreiras.
- Gravações idempotentes usam `createMany({ skipDuplicates: true })` (ON CONFLICT DO NOTHING) sobre índice único, para não abortar a transação do Postgres. Use-cases que gravam XP rodam dentro de `retryOnUniqueViolation`.
- Repositório só **grava** tabelas do próprio módulo. Ler tabela de outro módulo num repositório (join com `users` para nome, com `tasks` para XP) é permitido.
- Todo módulo novo que usa tempo registra `{ provide: CLOCK, useValue: systemClock }` (como o `AuthModule`) e lê a hora só pelo `Clock`.
- Rota sem matrícula numa carreira (usuário que ainda não fez onboarding) responde 409 `onboarding_required` onde a carreira é necessária (`/trail*`, `/stages/*`, `/tasks/*`, `/me/summary`).
- Todo `*.int.test.ts` deste plano que usa conteúdo chama `seedTestCatalog(testApp)` (Task 1) no `beforeEach`, logo após `createTestApp()`.
- Migração por task: `npm run db:migrate:dev -- --name <nome>` com o nome indicado; nunca editar migração já commitada.
- `npm run check` verde ao fim de cada task. Commits em inglês (Conventional Commits) terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

**Fora deste plano:** `POST /album/stickers/:id/share` (cria post: entra no Plano 3 com `community`); `studyRoom`, `unreadNotifications` e `avatarUrl` reais no summary (Planos 3 e 4); flags de privacidade no ranking e nos nomes (Plano 3); perguntas de entrevista (Plano 4).

## Review Focus

1. **Virada de dia e de semana em SP:** atividade às 23:30 de SP (02:30Z do dia seguinte) conta no dia de SP, e XP de domingo 23:59 SP fica na semana que termina. Testes na Task 3 (`sao-paulo-time` e `StudyDays`) e na Task 7.
2. **Duplo clique em "concluir":** duas conclusões aprovadas da mesma tarefa em paralelo dão o XP da tarefa (e o bônus de etapa) uma vez só. Teste na Task 5.
3. **Gabarito não vaza:** `GET /tasks/:id` nunca traz `correctOptionId` nem `explanation`; `POST /tasks/:id/answers` em tarefa bloqueada responde 409 antes de revelar qualquer coisa. Testes na Task 5.
4. **Respostas malformadas na conclusão** (pergunta repetida, faltando, de outra tarefa, opção de outra pergunta) respondem 422 `invalid_answers` e nunca aprovam. Testes na Task 5.
5. **Cadastro OAuth de quem já tem conta** (ex.: Google sem dica → Ana) entra na conta existente sem sobrescrever nome, telefone nem carreira, e sem criar uma segunda conta. Teste na Task 6.

---

### Task 1: Modelo e leitura do catálogo (`content`)

**Files:**

- Modify: `prisma/schema.prisma`; migração `content`
- Create: `src/content/content.module.ts`, `src/content/index.ts`, `src/content/interfaces/content.repository.ts`, `src/content/repositories/prisma-content.repository.ts`
- Create: `test/catalog-data.ts` (dados puros do catálogo de teste), `test/catalog.ts` (grava o catálogo num banco de teste)
- Test: `src/content/repositories/prisma-content.repository.int.test.ts`
- Modify: `src/app.module.ts` (`ContentModule`)

**Interfaces:**

- Produces (`src/content/index.ts`): `ContentModule`, `CONTENT_REPOSITORY` e os tipos abaixo.

```ts
export interface TaskOutline {
  id: string;
  stageId: string;
  position: number;
  title: string;
  headline: string;
  xp: number;
  minutes: number;
  mentorId: string | null;
}
export interface StageOutline {
  id: string;
  careerId: string;
  index: number;
  title: string;
  description: string;
  tasks: TaskOutline[];
}
export interface CareerOutline {
  id: string;
  name: string;
  published: boolean;
  summary: string;
  dayToDay: string[];
  totalStages: number;
  stages: StageOutline[];
}
export interface QuizOption {
  id: string;
  label: string;
}
export interface QuizQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
}
export interface TaskContent extends TaskOutline {
  careerId: string;
  topic: string;
  readingMinutes: number;
  reading: string[];
  mentorName: string | null;
  questions: QuizQuestion[];
}
export interface StageMaterial {
  id: string;
  title: string;
  kind: 'video' | 'course' | 'article';
  durationMinutes: number;
  source: string;
  price: 'free' | 'paid';
  affiliate: boolean;
  url: string;
}
export interface StageCertification {
  id: string;
  name: string;
  issuer: string;
  price: 'free' | 'paid';
  url: string;
}
export interface StageRecommendationContent {
  id: string;
  mentorId: string;
  mentorName: string;
  materialTitle: string;
  quote: string;
}
export interface StageResources {
  materials: StageMaterial[];
  certifications: StageCertification[];
  recommendation: StageRecommendationContent | null;
}
export interface DiscoveryOptionContent {
  id: string;
  label: string;
  weights: Record<string, number>;
}
export interface DiscoveryQuestionContent {
  id: string;
  prompt: string;
  options: DiscoveryOptionContent[];
}
export interface ContentRepository {
  listCareers(tx: Tx): Promise<CareerOutline[]>;
  findCareer(tx: Tx, careerId: string): Promise<CareerOutline | null>;
  findTask(tx: Tx, taskId: string): Promise<TaskContent | null>;
  findStageResources(tx: Tx, stageId: string): Promise<StageResources>;
  listDiscoveryQuestions(tx: Tx): Promise<DiscoveryQuestionContent[]>;
}
```

- Produces (`test/catalog-data.ts` e `test/catalog.ts`): `seedTestCatalog(testApp: TestApp): Promise<void>`, `seedTestCatalogWith(database: DatabaseService): Promise<void>`, `testMentor = { id, name: 'Carla Menezes', email: 'carla@nortly.dev' }`, `testCareers: CareerOutline[]`, `testQuiz(taskId): QuizQuestion[]`, `answersFor(taskId: string, correct: number): { questionId: string; optionId: string }[]` (as primeiras `correct` perguntas certas, as demais com `-o1`).

Catálogo de teste (usado por todas as tasks):

| Carreira    | Publicada | `totalStages` | Etapas → tarefas (xp)                                                                                      |
| ----------- | --------- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `back-end`  | sim       | 2             | `be-s1` (index 1): `be-t1` (30), `be-t2` (40, mentor Carla); `be-s2` (index 2): `be-t3` (50), `be-t4` (60) |
| `cloud`     | sim       | 1             | `cl-s1`: `cl-t1` (30)                                                                                      |
| `front-end` | não       | 6             | nenhuma                                                                                                    |

Cada tarefa tem perguntas `<task>-q1..q3`, opções `<q>-o1..o3`, gabarito `<q>-o2`. `be-s1` tem 1 material, 1 certificação e a recomendação da Carla; as outras etapas não têm recursos. Descoberta: `d1` (opções `d1-a` pesos `{ 'back-end': 2, cloud: 1 }`, `d1-b` `{ 'front-end': 2 }`) e `d2` (`d2-a` `{ cloud: 2 }`, `d2-b` `{ 'back-end': 2 }`).

- [x] **Step 1: Modelos no `prisma/schema.prisma`** (mesmas convenções do Plano 1: `@@map` snake_case plural, `@map` nos campos, datas `Timestamptz(3)`)

| Modelo                                          | Campos                                                                                                                                                                                                         |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Career` (`careers`)                            | `id`, `name`, `published`, `summary`, `dayToDay String[]`, `totalStages Int`, `position Int @unique`                                                                                                           |
| `Stage` (`stages`)                              | `id`, `careerId` (FK cascade), `index Int`, `title`, `description`; único `(careerId, index)`                                                                                                                  |
| `Task` (`tasks`)                                | `id`, `stageId` (FK cascade), `position Int`, `title`, `topic`, `headline`, `xp Int`, `minutes Int`, `readingMinutes Int`, `reading String[]`, `mentorId?` (FK `User`, `SetNull`); único `(stageId, position)` |
| `Question` (`questions`)                        | `id`, `taskId` (FK cascade), `position`, `prompt`, `correctOptionId`, `explanation`; único `(taskId, position)`                                                                                                |
| `QuestionOption` (`question_options`)           | `id`, `questionId` (FK cascade), `position`, `label`; único `(questionId, position)`                                                                                                                           |
| `Material` (`materials`)                        | `id`, `stageId` (FK cascade), `position`, `title`, `kind` (enum `MaterialKind`: `video`, `course`, `article`), `durationMinutes`, `source`, `price` (enum `Price`: `free`, `paid`), `affiliate`, `url`         |
| `Certification` (`certifications`)              | `id`, `stageId` (FK cascade), `position`, `name`, `issuer`, `price`, `url`                                                                                                                                     |
| `StageRecommendation` (`stage_recommendations`) | `id`, `stageId` (FK cascade, `@unique`), `mentorId` (FK `User` cascade), `materialTitle`, `quote`                                                                                                              |
| `DiscoveryQuestion` (`discovery_questions`)     | `id`, `position Int @unique`, `prompt`                                                                                                                                                                         |
| `DiscoveryOption` (`discovery_options`)         | `id`, `questionId` (FK cascade), `position`, `label`, `weights Json`                                                                                                                                           |

Rodar `npm run db:migrate:dev -- --name content`.

- [x] **Step 2: Escrever `test/catalog-data.ts`, `test/catalog.ts` e o teste de integração do repositório**

```ts
it('lists careers by position with stages by index and tasks by position', async () => {
  const careers = await database.transaction((tx) => repository.listCareers(tx));
  expect(careers.map((c) => c.id)).toEqual(['back-end', 'cloud', 'front-end']);
  expect(careers[0]?.stages.map((s) => s.tasks.map((t) => t.id))).toEqual([
    ['be-t1', 'be-t2'],
    ['be-t3', 'be-t4'],
  ]);
  expect(careers[2]).toMatchObject({ published: false, totalStages: 6, stages: [] });
});

it('finds a task with its quiz, career and mentor name', async () => {
  const task = await database.transaction((tx) => repository.findTask(tx, 'be-t2'));
  expect(task).toMatchObject({
    careerId: 'back-end',
    stageId: 'be-s1',
    xp: 40,
    mentorName: 'Carla Menezes',
  });
  expect(task?.questions.map((q) => q.correctOptionId)).toEqual([
    'be-t2-q1-o2',
    'be-t2-q2-o2',
    'be-t2-q3-o2',
  ]);
  expect(task?.questions[0]?.options).toHaveLength(3);
});

it('returns null for an unknown task and empty resources for a bare stage', async () => {
  expect(await database.transaction((tx) => repository.findTask(tx, 'nope'))).toBeNull();
  expect(await database.transaction((tx) => repository.findStageResources(tx, 'be-s2'))).toEqual({
    materials: [],
    certifications: [],
    recommendation: null,
  });
});

it('parses discovery weights', async () => {
  const questions = await database.transaction((tx) => repository.listDiscoveryQuestions(tx));
  expect(questions[0]?.options[0]?.weights).toEqual({ 'back-end': 2, cloud: 1 });
});
```

(`database = new DatabaseService({ DATABASE_URL: db.url })` sobre `createTestDatabase()`, como em `database.service.int.test.ts`; `seedTestCatalogWith(database)` no `beforeEach`.)

- [x] **Step 3: Rodar `npm run test:int -- src/content`** — Expected: FAIL (repositório inexistente).

- [x] **Step 4: Implementar `PrismaContentRepository`, `ContentModule` (provê e exporta `CONTENT_REPOSITORY`) e `index.ts`**
      Ordenação no `orderBy` do Prisma; `weights` validado com `z.record(z.string(), z.number())` no repositório; `mentorName` vem do `include` do mentor.

- [x] **Step 5: Rodar `npm run check`** — Expected: verde.

- [x] **Step 6: Commit** — `feat: add career catalog model and content repository`

---

### Task 2: Seed de conteúdo

**Files:**

- Create: `src/database/seed-careers.ts` (carreiras e títulos de etapa), `src/database/seed-backend-intro.ts` (etapa 1 do back-end, verbatim do mock), `src/database/seed-lorem.ts` (gerador determinístico), `src/database/seed-resources.ts`, `src/database/seed-discovery.ts`, `src/database/seed-mentors.ts`, `src/database/seed-content.ts`
- Modify: `src/database/seed.ts`
- Test: `src/database/seed-content.int.test.ts`

**Interfaces:**

- Consumes: modelos da Task 1.
- Produces: `seedMentors(tx: Tx, passwordHash: string): Promise<SeedMentor[]>` com `SeedMentor { id: string; name: string }`; `seedContent(tx: Tx, mentors: SeedMentor[]): Promise<void>`.

Conteúdo (spec seção 8):

| Carreira              | Publicada | Etapas (slug: título)                                                                                                                                                                                                                                                          |
| --------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `back-end` Back-end   | sim       | `servidores-e-apis`: Servidores e APIs; `bancos-de-dados`: Bancos de dados; `autenticacao-e-seguranca`: Autenticação e segurança; `testes-automatizados`: Testes automatizados; `filas-e-mensageria`: Filas e mensageria; `deploy-e-observabilidade`: Deploy e observabilidade |
| `cloud` Cloud         | sim       | `fundamentos-de-nuvem`, `redes-na-nuvem`, `conteineres`, `infraestrutura-como-codigo`, `ci-cd`, `custos-e-monitoramento`                                                                                                                                                       |
| `dados` Dados         | sim       | `planilhas-e-sql`, `modelagem-de-dados`, `python-para-dados`, `visualizacao`, `estatistica-aplicada`                                                                                                                                                                           |
| `front-end` Front-end | não       | nenhuma; `totalStages: 6`                                                                                                                                                                                                                                                      |

- `name`, `summary` e `dayToDay` das carreiras: verbatim de `W/src/mocks/db/content.ts`. Descrição de etapa: uma frase em português por etapa (texto livre).
- Etapa `servidores-e-apis`: as 5 tarefas do mock (`como-a-web-funciona` … `apis-rest`) com título, tópico, headline, xp, minutos, leitura e perguntas verbatim; materiais, certificações e recomendação verbatim de `W/src/mocks/db/materials.ts` (recomendação da mentora Carla Menezes).
- Demais etapas: quantidade de tarefas pelo `index` = `[5, 4, 6, 5, 4, 6][index - 1]`; tarefa `<stageId>-<n>`; XP pela posição = `[30, 40, 50, 60, 45, 35][n - 1]`; minutos `xp / 5`; `readingMinutes` 3–5; título `<título da etapa> · parte <n>`; leitura com 2 parágrafos e perguntas com 3 opções em lorem do `seed-lorem.ts`; gabarito `o${(n % 3) + 1}`. Cada etapa: 3 materiais (vídeo grátis, curso pago com `affiliate: true`, artigo grátis), 1 certificação e 1 recomendação; a tarefa de posição 2 tem `mentorId` do mentor da etapa.
- Mentores (`seed-mentors.ts`): Carla Menezes (`carla@nortly.dev`), Rafael Lima, Júlia Prado, Diego Santos (`<primeiro-nome-sem-acento>@nortly.dev`), senha `nortly123`, `onboardingCompletedAt` nulo neste task (a matrícula entra na Task 10). Etapas distribuem mentores em rodízio a partir da Carla.
- Descoberta: as 6 perguntas do `W/src/mocks/onboarding-discovery.ts`, com ids, textos e pesos verbatim.
- `seed.ts`: `truncateAll` → `seedUsers` → `seedMentors` → `seedContent`, na mesma transação. O hash da senha é calculado uma vez e repassado.

- [x] **Step 1: Escrever `seed-content.int.test.ts`** (banco novo com `createTestDatabase()`, roda `seedMentors` + `seedContent` numa transação)

```ts
it('seeds three published careers and an unpublished front-end', async () => {
  const careers = await database.transaction((tx) => repository.listCareers(tx));
  expect(careers.map((c) => [c.id, c.published, c.stages.length, c.totalStages])).toEqual([
    ['back-end', true, 6, 6], ['cloud', true, 6, 6], ['dados', true, 5, 5], ['front-end', false, 0, 6],
  ]);
});

it('gives every stage 4 to 6 tasks with xp 30-60 and three answerable questions', async () => {
  for (const career of careers.filter((c) => c.published)) for (const stage of career.stages) {
    expect(stage.tasks.length).toBeGreaterThanOrEqual(4);
    expect(stage.tasks.length).toBeLessThanOrEqual(6);
    for (const outline of stage.tasks) {
      const task = await database.transaction((tx) => repository.findTask(tx, outline.id));
      expect(outline.xp).toBeGreaterThanOrEqual(30);
      expect(outline.xp).toBeLessThanOrEqual(60);
      expect(task?.questions).toHaveLength(3);
      for (const q of task?.questions ?? []) expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
    }
  }
});

it('never shares stage or task ids between careers and gives each stage resources', async () => { ... });
it('seeds the six discovery questions with four options each', async () => { ... });
```

(Os dois últimos: `new Set(ids).size === ids.length` sobre todas as etapas e tarefas; cada etapa publicada com `materials.length >= 1`, `certifications.length >= 1` e `recommendation !== null`; 6 perguntas `d1..d6` com 4 opções.)

- [x] **Step 2: Rodar `npm run test:int -- src/database/seed-content`** — Expected: FAIL.
- [x] **Step 3: Implementar os arquivos `seed-*.ts` listados** (cada um ≤ 250 linhas; o lorem é uma lista fixa de frases indexada por `(stageIndex, position, k)`, nunca `Math.random`).
- [x] **Step 4: Rodar `npm run test:int -- src/database/seed-content` e `docker compose up -d && npm run db:seed`** — Expected: PASS; seed imprime a mensagem de sucesso.
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: seed career catalog, discovery quiz and mentors`

---

### Task 3: Núcleo de progresso (`progress`): XP, nível, streak e timer

**Files:**

- Create: `src/common/sao-paulo-time.ts` (+ teste), `src/config/product-rules.ts`
- Modify: `prisma/schema.prisma`; migração `progress`
- Create em `src/progress/`: `progress.module.ts`, `index.ts`, `xp-ledger.ts` (+ teste), `study-days.ts` (+ teste)
- `domain/`: `level.ts`, `streak.ts`, `activity.ts`, `bonus.ts` (+ testes)
- `interfaces/`: `xp-event.repository.ts`, `study-activity.repository.ts`
- `repositories/`: `prisma-xp-event.repository.ts`, `prisma-study-activity.repository.ts`
- `dtos/progress.dto.ts`; `use-cases/get-progress.use-case.ts`, `use-cases/complete-timer.use-case.ts` (+ testes); `controllers/progress.controller.ts`
- Create: `test/fakes/xp-event-repository.ts`, `test/fakes/study-activity-repository.ts`
- Test: `src/progress/progress.int.test.ts`

**Interfaces:**

- Produces (`src/common/sao-paulo-time.ts`): `dayKey(at: Date): string` (`YYYY-MM-DD` em SP); `addDays(day: string, amount: number): string`; `startOfDay(day: string): Date` (instante de 00:00 SP); `weekRange(at: Date): { start: Date; end: Date }` (segunda 00:00 SP até a segunda seguinte, `end` exclusivo); `previousWeekRange(at: Date)`. Implementar com `Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })` e o offset de `timeZoneName: 'longOffset'`; sem offset fixo.
- Produces (`src/config/product-rules.ts`): `productRules` com os valores das Global Constraints (`as const`).
- Produces (`src/progress/index.ts`): `ProgressModule`, `XpLedger`, `StudyDays`, `levelFor`, tipos abaixo.

```ts
export interface LevelInfo {
  level: number;
  progressPercent: number;
  toNextLevel: number;
}
export type XpEventKind = 'task' | 'stage' | 'bonus';
export interface XpAward {
  kind: XpEventKind;
  sourceId: string;
  title: string;
  detail: string;
  xp: number;
  occurredAt: Date;
}
export interface XpTotals {
  total: number;
  weekly: number;
  level: LevelInfo;
}
export class XpLedger {
  award(tx: Tx, userId: string, award: XpAward): Promise<boolean>;
  totals(tx: Tx, userId: string, at: Date): Promise<XpTotals>;
}
export type StudyActivityKind = 'task' | 'timer' | 'room';
export interface StudyActivityInput {
  kind: StudyActivityKind;
  occurredAt: Date;
  activeSeconds?: number;
}
export interface StreakView {
  current: number;
  record: number;
  countedToday: boolean;
  runStart: string | null;
}
export interface StudyDayOutcome {
  streakCounted: boolean;
  streakDays: number;
  bonusXp: number;
}
export class StudyDays {
  record(tx: Tx, userId: string, activity: StudyActivityInput): Promise<StudyDayOutcome>;
  streak(tx: Tx, userId: string, at: Date): Promise<StreakView>;
}
```

- `award` devolve `false` quando o evento `(userId, kind, sourceId)` já existia. `record` grava a atividade; se o dia (SP) ainda não tinha atividade, `streakCounted = true`, e se o streak resultante for múltiplo de 7 concede o bônus (`kind: 'bonus'`, `sourceId` = o dia, título `Bônus de 7 dias`, detalhe `Sequência completa`, 100 XP) e devolve `bonusXp: 100`. O `room` existe para o Plano 3.

Modelos:

| Modelo                               | Campos                                                                                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `XpEvent` (`xp_events`)              | `id`, `userId` (FK cascade), `kind` (enum `XpEventKind`), `sourceId`, `title`, `detail`, `xp Int`, `occurredAt`; único `(userId, kind, sourceId)`; índice `(occurredAt)` |
| `StudyActivity` (`study_activities`) | `id`, `userId` (FK cascade), `kind` (enum `StudyActivityKind`), `day @db.Date`, `activeSeconds Int?`, `occurredAt`; índice `(userId, day)`                               |

Repositórios: `XpEventRepository { insertIfAbsent(tx, event: XpEventRecord): Promise<boolean>; sum(tx, userId, range?: { start: Date; end: Date }): Promise<number>; recent(tx, userId, limit): Promise<XpEventRecord[]>; bonusDays(tx, userId): Promise<string[]> }` e `StudyActivityRepository { create(tx, activity: StudyActivityRecord): Promise<void>; countsByDay(tx, userId): Promise<Map<string, number>>; recentTimers(tx, userId, limit): Promise<StudyActivityRecord[]> }`. O `day` sai e entra como `YYYY-MM-DD` (o repositório converte de/para `@db.Date`).

Endpoints:

| Rota                   | Corpo                             | Sucesso                                                          | Erros                                                   |
| ---------------------- | --------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------- |
| `GET /progress`        | —                                 | 200 `progressOverviewSchema` (`W/src/features/progress/schemas`) | 401                                                     |
| `POST /timer/complete` | `{ activeSeconds }` (int 0–86400) | 200 `timerCompletionSchema`                                      | 422 `timer_incomplete` (< 900), 422 `invalid_body`, 401 |

`GET /progress`: `today` = `dayKey(now)`; `xp` de `XpLedger.totals`; `streak` = `{ current, record, countedToday }`; `activity` = 42 níveis (o último é hoje, `min(3, atividades do dia)`); `bonus` = `{ xp: 100, everyDays: 7, received, daysToNext: 7 - (current % 7) }`, com `received` = existe dia de bônus `>= runStart`; `timerMinutes: 15`; `history` = eventos de XP + timers (`kind: 'timer'`, título `Timer de estudo`, detalhe `<minutos> min concluídos`, `xp: 0`) por `occurredAt` desc, até 50, `date` = `dayKey(occurredAt)`.

- [x] **Step 1: Testes de domínio e tempo**

```ts
expect(dayKey(new Date('2026-10-21T02:30:00Z'))).toBe('2026-10-20');
expect(weekRange(new Date('2026-10-21T15:00:00Z'))).toEqual({
  start: new Date('2026-10-19T03:00:00.000Z'),
  end: new Date('2026-10-26T03:00:00.000Z'),
});
expect(weekRange(new Date('2026-10-26T02:59:00Z')).start).toEqual(
  new Date('2026-10-19T03:00:00.000Z'),
);
expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
expect(addDays('2026-03-01', -1)).toBe('2026-02-28');

expect(levelFor(0)).toEqual({ level: 1, progressPercent: 0, toNextLevel: 100 });
expect(levelFor(100)).toEqual({ level: 2, progressPercent: 0, toNextLevel: 150 });
expect(levelFor(250)).toEqual({ level: 3, progressPercent: 0, toNextLevel: 200 });
expect(levelFor(1240)).toEqual({ level: 6, progressPercent: 69, toNextLevel: 110 });

expect(streakOf([], '2026-10-21')).toEqual({
  current: 0,
  record: 0,
  countedToday: false,
  runStart: null,
});
expect(streakOf(['2026-10-20'], '2026-10-21')).toMatchObject({ current: 1, countedToday: false });
expect(streakOf(['2026-10-19', '2026-10-20', '2026-10-21'], '2026-10-21')).toMatchObject({
  current: 3,
  countedToday: true,
  runStart: '2026-10-19',
});
expect(streakOf(['2026-10-18', '2026-10-19'], '2026-10-21')).toMatchObject({
  current: 0,
  record: 2,
});

const levels = activityLevels(
  new Map([
    ['2026-10-21', 5],
    ['2026-09-10', 2],
  ]),
  '2026-10-21',
  42,
);
expect(levels).toHaveLength(42);
expect(levels.at(-1)).toBe(3);
expect(levels.at(0)).toBe(2);
```

(`'2026-09-10'` é exatamente 41 dias antes de `'2026-10-21'`.)

- [x] **Step 2: Testes de `StudyDays` e `XpLedger` com fakes e `FakeClock`**
  - `counts the Sao Paulo day for an activity at 23:30 local time`: atividade em `2026-10-21T02:30:00Z` e outra em `2026-10-21T12:00:00Z` → a segunda devolve `streakCounted: true`, `streakDays: 2`.
  - `awards the seven-day bonus once`: 6 dias seguidos já gravados terminando ontem; `record` hoje → `{ streakCounted: true, streakDays: 7, bonusXp: 100 }`; segundo `record` no mesmo dia → `{ streakCounted: false, streakDays: 7, bonusXp: 0 }`; `totals.total === 100`.
  - `award is idempotent per source`: dois `award` com o mesmo `(kind, sourceId)` → `true`, depois `false`; `totals.total` conta uma vez.
  - `weekly only sums events inside the Sao Paulo week`: evento em `2026-10-19T02:59:00Z` (domingo 23:59 SP) fica fora da semana de `2026-10-21`.

- [x] **Step 3: Rodar `npm test -- src/common src/progress`** — Expected: FAIL.
- [x] **Step 4: Implementar tempo, regras, domínio, modelos (`npm run db:migrate:dev -- --name progress`), repositórios e helpers da raiz.**
- [x] **Step 5: Testes dos use-cases e de integração**
  - Unit `CompleteTimerUseCase`: 899 → `UnprocessableError` `timer_incomplete`; 900 → grava atividade `timer` com `activeSeconds: 900` e nenhum evento de XP.
  - Unit `GetProgressUseCase`: bônus `received: true` só quando o dia de bônus está dentro da sequência atual; `history` mistura timer e tarefa em ordem decrescente.
  - `progress.int.test.ts`: usuário novo → `xp.total 0`, `level 1`, `activity` com 42 zeros, `streak.current 0`; `POST /timer/complete { activeSeconds: 900 }` → `{ streakCounted: true, streakDays: 1, bonusXp: 0 }`, segundo → `streakCounted: false`; depois disso `GET /progress` tem `history[0].kind === 'timer'`, `xp.total 0` e `activity.at(-1) === 2`; `{ activeSeconds: '900' }` → 422 `invalid_body`; `{ activeSeconds: 600 }` → 422 `timer_incomplete`; sem cookie → 401.
- [x] **Step 6: Implementar dtos, use-cases, controller e `ProgressModule` (exporta `XpLedger`, `StudyDays`); registrar no `AppModule`.**
- [x] **Step 7: Rodar `npm run check`** — Expected: verde.
- [x] **Step 8: Commit** — `feat: add xp ledger, study-day streak and study timer`

---

### Task 4: Trilha e etapa (`trail`)

**Files:**

- Modify: `prisma/schema.prisma`; migração `trail`
- Create em `src/trail/`: `trail.module.ts`, `index.ts`, `trails.ts` (+ teste)
- `domain/`: `trail-state.ts`, `task-progress.ts` (+ testes)
- `interfaces/`: `enrollment.repository.ts`, `task-attempt.repository.ts`, `recommendation-feedback.repository.ts`
- `repositories/`: `prisma-enrollment.repository.ts`, `prisma-task-attempt.repository.ts`, `prisma-recommendation-feedback.repository.ts`
- `dtos/trail.dto.ts`
- `use-cases/`: `get-trail`, `get-trail-completion`, `get-stage`, `set-recommendation-helped`, `report-recommendation` (`.use-case.ts` + `.use-case.test.ts`)
- `controllers/trail.controller.ts`, `controllers/stage.controller.ts`
- Create: `test/fakes/content-repository.ts` (sobre `test/catalog-data.ts`), `test/fakes/enrollment-repository.ts`, `test/fakes/task-attempt-repository.ts`, `test/fakes/recommendation-feedback-repository.ts`, `test/trail.ts`
- Test: `src/trail/trail.int.test.ts`

**Interfaces:**

- Consumes: `CONTENT_REPOSITORY`, `CareerOutline`, `TaskOutline` (Task 1); `productRules` (Task 3).
- Produces (`src/trail/index.ts`): `TrailModule`, `Trails`, tipos abaixo.

```ts
export interface TaskAttemptRecord {
  id: string;
  userId: string;
  taskId: string;
  correctCount: number;
  total: number;
  passed: boolean;
  attemptedAt: Date;
}
export interface TaskProgress {
  passed: boolean;
  perfect: boolean;
  failedLastAttempt: boolean;
}
export type TaskStatus = 'done' | 'current' | 'locked';
export interface TaskState {
  task: TaskOutline;
  status: TaskStatus;
  failedLastAttempt: boolean;
  perfect: boolean;
}
export interface StageState {
  stage: StageOutline;
  tasks: TaskState[];
  done: boolean;
}
export interface TrailState {
  stages: StageState[];
  currentStage: StageState | null;
  nextTask: TaskOutline | null;
  completed: boolean;
}
export interface LoadedTrail {
  career: CareerOutline;
  state: TrailState;
}
export class Trails {
  enroll(tx: Tx, userId: string, careerId: string, at: Date): Promise<void>;
  careerIdOf(tx: Tx, userId: string): Promise<string | null>;
  load(tx: Tx, userId: string): Promise<LoadedTrail | null>;
  require(tx: Tx, userId: string): Promise<LoadedTrail>;
}
```

`require` lança `ConflictError('onboarding_required', ...)` sem matrícula. `summarizeAttempts(attempts: TaskAttemptRecord[]): Map<string, TaskProgress>` em `domain/task-progress.ts`: `passed` = alguma aprovada; `perfect` = alguma aprovada com `correctCount === total`; `failedLastAttempt` = não aprovada e a última tentativa reprovou. `buildTrailState(career, progress)` em `domain/trail-state.ts`: as tarefas da carreira inteira em sequência (etapa por `index`, tarefa por `position`); a primeira não aprovada é `current`, as seguintes `locked`; `currentStage` = primeira etapa com tarefa não aprovada, senão a última (nula sem etapas); `completed` = `published && stages.length === totalStages && toda etapa tem tarefa && todas aprovadas`.

Modelos:

| Modelo                                               | Campos                                                                                                                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TrailEnrollment` (`trail_enrollments`)              | `userId` (`@id`, FK cascade), `careerId` (FK `Career`), `enrolledAt`                                                                                                          |
| `TaskAttempt` (`task_attempts`)                      | `id`, `userId` (FK cascade), `taskId` (FK `Task` cascade), `correctCount`, `total`, `passed`, `attemptedAt`; índice `(userId, taskId)`                                        |
| `RecommendationFeedback` (`recommendation_feedback`) | `recommendationId` (FK cascade), `userId` (FK cascade), `helped Boolean @default(false)`, `reported Boolean @default(false)`, `updatedAt`; `@@id([recommendationId, userId])` |

Endpoints (respostas: `trailSchema`, `trailCompletionSchema`, `stageDetailsSchema`, `okSchema` de `W/src/features/trail/schemas`):

| Rota                                          | Corpo                 | Sucesso                                   | Erros                                                                                |
| --------------------------------------------- | --------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------ |
| `GET /trail`                                  | —                     | 200 `Trail`                               | 409 `onboarding_required`                                                            |
| `GET /trail/completion`                       | —                     | 200 `{ career, stagesCount, tasksCount }` | 409 `onboarding_required`, 409 `trail_not_completed`                                 |
| `GET /stages/:stageId`                        | —                     | 200 `StageDetails`                        | 404 `stage_not_found` (inclusive etapa de outra carreira), 409 `onboarding_required` |
| `POST /stages/:stageId/recommendation/helped` | `{ helped: boolean }` | 200 `{ ok: true }`                        | 404 `stage_not_found`, 404 `recommendation_not_found`, 422 `invalid_body`            |
| `POST /stages/:stageId/recommendation/report` | —                     | 200 `{ ok: true }`                        | 404 `stage_not_found`, 404 `recommendation_not_found`                                |

`GET /trail`: `stage` = etapa atual com `total = totalStages` e contagens dela; `nextStage` = `{ index: stage.index + 1, bonusXp: 50 }` quando `stage.index < totalStages`, senão `null`; `tasks` = tarefas da etapa atual com `failedLastAttempt`. `GET /stages/:id`: `xpSoFar` = soma do XP das tarefas `done` da etapa; `recommendation.helpedCount` = linhas com `helped = true`; `helpedByMe` e `reported` do próprio usuário.

`test/trail.ts`: `onboardedAgent(testApp, options?: { careerId?: string; email?: string }): Promise<{ agent: supertest.Agent; user: UserRecord }>` (cria usuário com `onboardingCompletedAt`, grava a matrícula pelo `Trails` do container e faz login).

- [x] **Step 1: Testes de domínio** (`buildTrailState` sobre `testCareers[0]`)
  - Sem tentativas: `be-t1` `current`, `be-t2..t4` `locked`, `currentStage.stage.id === 'be-s1'`, `nextTask.id === 'be-t1'`.
  - `be-t1` e `be-t2` aprovadas: `currentStage.stage.id === 'be-s2'`, `be-t3` `current`, `stages[0].done === true`.
  - `be-t1` reprovada: `be-t1` `current` com `failedLastAttempt: true`.
  - Todas aprovadas: `completed: true`, `nextTask: null`, `currentStage.stage.id === 'be-s2'`.
  - Carreira com `totalStages: 3` e as duas etapas aprovadas: `completed: false`.
  - `summarizeAttempts`: reprovada depois aprovada → `{ passed: true, failedLastAttempt: false }`; aprovada com 3/3 → `perfect: true`; aprovada com 2/3 → `perfect: false`.
- [x] **Step 2: Rodar `npm test -- src/trail/domain`** — Expected: FAIL. Implementar e rodar — Expected: PASS.
- [x] **Step 3: Modelos, migração `trail`, repositórios, `Trails` (+ teste unitário de `require` → `onboarding_required`).**
- [x] **Step 4: Testes de use-case com fakes e `trail.int.test.ts`**

```ts
it('starts a fresh trail on the first task', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.get('/trail').expect(200);
  expect(res.body).toMatchObject({
    career: { id: 'back-end', name: 'Back-end' },
    stage: { id: 'be-s1', index: 1, total: 2, tasksDone: 0, tasksTotal: 2 },
    nextStage: { index: 2, bonusXp: 50 },
  });
  expect(res.body.tasks.map((t: { status: string }) => t.status)).toEqual(['current', 'locked']);
});

it('asks for onboarding when there is no enrollment', async () => {
  await createUser(testApp, { email: 'x@nortly.dev' });
  const agent = await signIn(testApp, 'x@nortly.dev');
  const res = await agent.get('/trail').expect(409);
  expect(res.body.code).toBe('onboarding_required');
});
```

E ainda: `/trail/completion` antes do fim → 409 `trail_not_completed`; `GET /stages/cl-s1` para quem está no back-end → 404 `stage_not_found`; `GET /stages/be-s2` → tarefas todas `locked`, `recommendation: null`; `helped` de dois usuários → `helpedCount: 2` e `helpedByMe: true`, desfazer um → `1`; `report` → `reported: true` só para quem denunciou; `helped` em `be-s2` → 404 `recommendation_not_found`; `{ helped: 'yes' }` → 422 `invalid_body`.

- [x] **Step 5: Implementar dtos, use-cases, controllers e `TrailModule` (importa `ContentModule`, exporta `Trails`); registrar no `AppModule`.**
- [x] **Step 6: Rodar `npm run check`** — Expected: verde.
- [x] **Step 7: Commit** — `feat: add sequential trail, stage details and mentor recommendation feedback`

---

### Task 5: Tarefa e quiz

**Files:**

- Create em `src/trail/`: `dtos/task.dto.ts`; `use-cases/get-task`, `check-answer`, `complete-task` (`.use-case.ts` + `.use-case.test.ts`); `domain/quiz.ts` (+ teste); `controllers/task.controller.ts`
- Modify: `src/trail/trail.module.ts` (importa `ProgressModule`)
- Test: `src/trail/task.int.test.ts`

**Interfaces:**

- Consumes: `Trails`, `TaskAttemptRepository` (Task 4); `CONTENT_REPOSITORY.findTask` (Task 1); `XpLedger`, `StudyDays`, `levelFor` (Task 3).
- Produces: `CompleteTaskUseCase.execute(userId: string, taskId: string, answers: QuizAnswer[]): Promise<QuizResult>` com `QuizAnswer { questionId: string; optionId: string }` e `QuizResult` igual a `quizResultSchema` (`W/src/features/task/schemas/task.schema.ts`). A Task 10 o usa no seed.
- Produces (`domain/quiz.ts`): `gradeQuiz(questions: QuizQuestion[], answers: QuizAnswer[]): { correctCount: number; total: number } | null` — `null` quando o número de respostas difere do de perguntas, há pergunta repetida, pergunta de fora da tarefa ou opção que não é da pergunta.

Endpoints:

| Rota                           | Corpo                                 | Sucesso                 | Erros                                                                                            |
| ------------------------------ | ------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------ |
| `GET /tasks/:taskId`           | —                                     | 200 `taskDetailSchema`  | 404 `task_not_found` (inclusive de outra carreira), 409 `task_locked`, 409 `onboarding_required` |
| `POST /tasks/:taskId/answers`  | `{ questionId, optionId }`            | 200 `answerCheckSchema` | 404, 409 `task_locked`, 422 `question_not_found`, 422 `option_not_found`, 422 `invalid_body`     |
| `POST /tasks/:taskId/complete` | `{ answers: QuizAnswer[] }` (máx. 20) | 200 `quizResultSchema`  | 404, 409 `task_locked`, 422 `invalid_answers`, 422 `invalid_body`                                |

`GET /tasks/:id`: `position` = posição na etapa (1-based); `careerName`; `mentorName`; `status`; `passingScore: 2`; `questions` só com `id`, `prompt`, `options`.

`CompleteTaskUseCase`, dentro de `retryOnUniqueViolation(() => database.transaction(...))`, nesta ordem:

1. `Trails.require` → tarefa na carreira (senão 404) → `locked` → 409.
2. `gradeQuiz` → `null` → 422 `invalid_answers`. `passed = correctCount >= 2`; `alreadyCompleted = status === 'done'`; `levelBefore` de `XpLedger.totals`.
3. Grava a tentativa.
4. Se `passed && !alreadyCompleted`: `award` da tarefa (`sourceId` = taskId, título = título da tarefa, detalhe `Tarefa · quiz <c> de <t>`); se o `award` devolveu `false`, tratar como `alreadyCompleted` e pular o resto deste passo; recarregar o estado; se a etapa da tarefa ficou `done`, `award` da etapa (`sourceId` = stageId, título `Etapa <título>`, detalhe `Etapa concluída`, 50 XP); `StudyDays.record({ kind: 'task' })`.
5. Resultado: `xpEarned` = XP da tarefa só no passo 4; `bonusXp` = etapa + bônus de streak; `streakCounted`/`streakDays` do `record` (ou de `StudyDays.streak` quando não gravou); `newLevel` = nível depois se maior que `levelBefore`, senão `null`; `nextTaskId` = `passed ? state.nextTask?.id ?? null : null`; `trailCompleted` = `passed && !alreadyCompleted && state.completed`.

- [x] **Step 1: Testes de `gradeQuiz` e do `CompleteTaskUseCase` com fakes**
  - `gradeQuiz(testQuiz('be-t1'), answersFor('be-t1', 2))` → `{ correctCount: 2, total: 3 }`; com 2 respostas, com `q1` repetida, com `be-t2-q1` no lugar de `be-t1-q1`, ou com `be-t1-q2-o1` respondendo `q1` → `null`.
  - Primeira aprovação de `be-t1` → `{ passed: true, xpEarned: 30, bonusXp: 0, streakCounted: true, streakDays: 1, nextTaskId: 'be-t2', alreadyCompleted: false, trailCompleted: false }`.
  - Reprovação (1 certa) → `{ passed: false, xpEarned: 0, nextTaskId: null }` e o estado marca `failedLastAttempt`.
  - Refazer `be-t1` aprovada → `{ alreadyCompleted: true, xpEarned: 0, bonusXp: 0, streakCounted: false }`.
  - Aprovar `be-t2` depois de `be-t1` → `bonusXp: 50`, evento `stage` de `be-s1`, `nextTaskId: 'be-t3'`.
  - 70 XP anteriores + `be-t1` (30) → `newLevel: 2`.
  - `be-t3` com `be-t1` pendente → `ConflictError` `task_locked`.
  - As quatro tarefas aprovadas → a última devolve `trailCompleted: true`, `nextTaskId: null`.
- [x] **Step 2: Rodar `npm test -- src/trail`** — Expected: FAIL. Implementar `quiz.ts` e os três use-cases — Expected: PASS.
- [x] **Step 3: Escrever `task.int.test.ts`**

```ts
it('never exposes the answer key when opening a task', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.get('/tasks/be-t1').expect(200);
  expect(res.body).toMatchObject({
    id: 'be-t1',
    position: 1,
    careerName: 'Back-end',
    status: 'current',
    passingScore: 2,
  });
  expect(JSON.stringify(res.body)).not.toMatch(/correctOptionId|explanation/);
});

it('refuses to open or check a locked task', async () => {
  const { agent } = await onboardedAgent(testApp);
  expect((await agent.get('/tasks/be-t2').expect(409)).body.code).toBe('task_locked');
  const check = await agent
    .post('/tasks/be-t2/answers')
    .send({ questionId: 'be-t2-q1', optionId: 'be-t2-q1-o2' })
    .expect(409);
  expect(JSON.stringify(check.body)).not.toContain('explanation');
});

it('awards xp once when the same task is completed twice in parallel', async () => {
  const { agent } = await onboardedAgent(testApp);
  const body = { answers: answersFor('be-t1', 3) };
  await Promise.all([
    agent.post('/tasks/be-t1/complete').send(body),
    agent.post('/tasks/be-t1/complete').send(body),
  ]);
  expect((await agent.get('/progress').expect(200)).body.xp.total).toBe(30);
});
```

E ainda: `answers` com 2 itens → 422 `invalid_answers`; `be-t1` aprovada → `/trail` com `be-t1` `done` e `be-t2` `current`; `be-t2` aprovada → `bonusXp: 50` e `/trail` em `be-s2`; trilha inteira → `trailCompleted: true` e `/trail/completion` → `{ career: { id: 'back-end' }, stagesCount: 2, tasksCount: 4 }`; `GET /tasks/cl-t1` para quem está no back-end → 404 `task_not_found`; `/answers` com `be-t1-q9` → 422 `question_not_found`.

- [x] **Step 4: Implementar dtos e controller; registrar os use-cases no `TrailModule`.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add task quiz with first-pass xp, stage bonus and streak`

---

### Task 6: Onboarding e cadastro (`onboarding`)

**Files:**

- Modify em `src/auth/`: criar `oauth-accounts.ts` (+ teste; extraído do `OAuthLoginUseCase`, que passa a usá-lo); `interfaces/user.repository.ts` e `repositories/prisma-user.repository.ts` (`findByPhone`, `applyOnboarding`); `index.ts` (exporta `OAuthAccounts`, `OAUTH_PROVIDER`, `OAuthProvider`, `OAuthProviderName`, `SessionIssuer` já exportado); `auth.module.ts` (exporta `OAuthAccounts`, `OAUTH_PROVIDER`, `PASSWORD_HASHER` já exportado)
- Modify: `prisma/schema.prisma` (`User.phone @unique`, novos modelos); migração `onboarding`
- Create em `src/onboarding/`: `onboarding.module.ts`, `index.ts`, `onboarding-writer.ts` (+ teste)
- `domain/`: `suggest-careers.ts`, `phone.ts` (+ testes)
- `interfaces/`: `onboarding-profile.repository.ts`, `waitlist.repository.ts`; `repositories/prisma-onboarding-profile.repository.ts`, `repositories/prisma-waitlist.repository.ts`
- `dtos/onboarding.dto.ts`
- `use-cases/`: `list-onboarding-careers`, `get-discovery-questions`, `suggest-careers`, `join-waitlist`, `complete-onboarding`, `register` (`.use-case.ts` + `.use-case.test.ts`)
- `controllers/onboarding.controller.ts`
- Create: `test/fakes/onboarding-profile-repository.ts`, `test/fakes/waitlist-repository.ts`; Modify: `test/fakes/user-repository.ts`
- Test: `src/onboarding/onboarding.int.test.ts`

**Interfaces:**

- Consumes: `CONTENT_REPOSITORY` (Task 1), `Trails` (Task 4), `USER_REPOSITORY`, `PASSWORD_HASHER`, `PLAN_TIER_READER`, `SessionIssuer`, `toUser`, `setSessionCookies` (Plano 1).
- Produces (auth):
  - `OAuthAccounts.findOrCreate(tx: Tx, provider: OAuthProviderName, profile: OAuthProfile): Promise<UserRecord>` — mesma regra que hoje está no `OAuthLoginUseCase.findOrCreateUser`; os testes atuais do `OAuthLoginUseCase` continuam passando sem mudança.
  - `UserRepository.findByPhone(tx, phone: string): Promise<UserRecord | null>`; `UserRepository.applyOnboarding(tx, id: string, change: { name: string; phone: string; completedAt: Date }): Promise<UserRecord>`.
- Produces (onboarding): `OnboardingWriter.apply(tx: Tx, user: UserRecord, answers: OnboardingAnswers, at: Date): Promise<{ user: UserRecord; careerId: string; firstTaskId: string | null }>` — 422 `career_unavailable` (carreira inexistente ou não publicada), 409 `phone_taken` (telefone de outro usuário); grava o perfil, `applyOnboarding` e `Trails.enroll`; `firstTaskId` = `nextTask` da trilha recém-criada. Exportado no `index.ts` para o seed (Task 10).
- `OnboardingAnswers` = tipo de saída do `answersShape` (copiar de `W/src/features/onboarding/schemas/onboarding.schema.ts`; `phone` sai normalizado `+55<11 dígitos>`, `discoveryAnswers` com no máximo 20 itens).
- `normalizePhone(value: string): string | null` em `domain/phone.ts`: dígitos que casam `^[1-9]{2}9\d{8}$` → `+55` + dígitos; senão `null`.
- `suggestCareers(questions: DiscoveryQuestionContent[], publishedCareerIds: string[], answers: DiscoveryAnswer[]): CareerSuggestion[]` — o algoritmo de `W/src/mocks/onboarding-discovery.ts` (`suggestCareers`): só carreiras publicadas, peso ≥ 2 vira motivo, mínimo 2 e máximo 3 sugestões, até 2 motivos, empate pela ordem de `publishedCareerIds`.

Modelos:

| Modelo                                      | Campos                                                                                                                                 |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `OnboardingProfile` (`onboarding_profiles`) | `userId` (`@id`, FK cascade), `level`, `startingPoint`, `knowsGoal`, `reminderTime?` (`HH:MM`), `discoveryAnswers Json`, `completedAt` |
| `CareerWaitlistEntry` (`career_waitlist`)   | `id`, `careerId` (FK cascade), `userId` (FK cascade), `createdAt`; único `(careerId, userId)`                                          |

Endpoints (respostas: `W/src/features/onboarding/schemas/onboarding.schema.ts`):

| Rota                                          | Acesso  | Sucesso                                                            | Erros                                                                                                           |
| --------------------------------------------- | ------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `GET /onboarding/careers`                     | público | 200 `{ careers }` (não publicada: `stages: []`, `firstTask: null`) | —                                                                                                               |
| `GET /onboarding/discovery`                   | público | 200 `{ questions }` sem pesos                                      | —                                                                                                               |
| `POST /onboarding/discovery`                  | público | 200 `{ suggestions }`                                              | 422 `invalid_answers`                                                                                           |
| `POST /onboarding/careers/:careerId/waitlist` | público | 200 `{ ok: true }`                                                 | 404 `career_not_found`, 409 `career_published`                                                                  |
| `POST /onboarding/complete`                   | logado  | 200 `{ careerId, firstTaskId }`                                    | 409 `onboarding_completed`, 422 `career_unavailable`, 409 `phone_taken`, 422 `invalid_onboarding`               |
| `POST /onboarding/register`                   | público | 200 `{ careerId, firstTaskId, user }` + cookies de sessão          | 422 `invalid_onboarding`, 422 `invalid_account`, 409 `email_taken`, 409 `phone_taken`, 422 `career_unavailable` |

- Waitlist: com principal (`findPrincipal(cls)`) grava uma linha idempotente; anônimo responde `{ ok: true }` sem gravar (sem contato não há a quem avisar).
- Register `email`: `email` (`z.email()` após `normalizeEmail`) e `password` (≥ 8) obrigatórios, senão 422 `invalid_account`; e-mail existente → 409 `email_taken`; cria usuário `provider: 'email'` e aplica o onboarding. Register `google`/`github`: `OAuthProvider.resolve(method, email ?? null)` → `OAuthAccounts.findOrCreate`; se a conta já tem `onboardingCompletedAt`, **não** aplica respostas e devolve a carreira e a próxima tarefa atuais (`Trails.require`); senão aplica. Tudo em `retryOnUniqueViolation(transaction)`, que também emite a sessão (`SessionIssuer.issue`) e devolve `toUser` com o plano do `PlanTierReader`.

- [x] **Step 1: Testes de domínio** — `normalizePhone('(11) 91234-5678')` → `'+5511912345678'`; `normalizePhone('1191234567')` → `null`. `suggestCareers` sobre a descoberta de teste: `[{ d1, d1-a }, { d2, d2-b }]` → primeira `back-end` com motivos `['…d1-a label', '…d2-b label']`; sem respostas → 2 sugestões com `reasons: []`; `d1-b` (só front-end) → front-end nunca aparece; ids desconhecidos ignorados.
- [x] **Step 2: Refatorar o `OAuthLoginUseCase` para o `OAuthAccounts` e rodar `npm test -- src/auth`** — Expected: PASS sem mudar os testes existentes.
- [x] **Step 3: Testes de use-case com fakes** (`OnboardingWriter`, `CompleteOnboardingUseCase`, `RegisterUseCase`, `JoinWaitlistUseCase`), cobrindo cada erro da tabela, mais: OAuth de conta já onboarded devolve a carreira atual e o fake de perfil não recebe gravação.
- [x] **Step 4: Rodar `npm test -- src/onboarding`** — Expected: FAIL. Implementar modelos (migração `onboarding`), repositórios, domínio, writer e use-cases — Expected: PASS.
- [x] **Step 5: Escrever `onboarding.int.test.ts`**

```ts
const answers = {
  nickname: 'Bia',
  phone: '(11) 91234-5678',
  level: 'courses',
  startingPoint: 'studying',
  knowsGoal: true,
  careerId: 'back-end',
  reminderTime: '19:30',
  discoveryAnswers: [],
};

it('registers by email, normalizes the address and opens the trail', async () => {
  const agent = testApp.request();
  const res = await agent
    .post('/onboarding/register')
    .send({ ...answers, method: 'email', email: '  BIA@Nortly.dev ', password: 'segredo123' })
    .expect(200);
  expect(res.body).toMatchObject({
    careerId: 'back-end',
    firstTaskId: 'be-t1',
    user: { name: 'Bia', email: 'bia@nortly.dev', onboardingCompleted: true },
  });
  await agent.get('/trail').expect(200);
});

it('signs an already onboarded oauth account in without overwriting it', async () => {
  const { user } = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
  const res = await testApp
    .request()
    .post('/onboarding/register')
    .send({ ...answers, method: 'google', email: 'ana@nortly.dev', phone: '(21) 98888-7777' })
    .expect(200);
  expect(res.body.user).toMatchObject({ id: user.id, name: user.name });
  expect(await countUsers(testApp)).toBe(2);
});
```

(`countUsers` conta linhas de `users`, incluindo a mentora do catálogo.) E ainda: mesmo e-mail de novo → 409 `email_taken`; sem `password` → 422 `invalid_account`; `careerId: 'front-end'` → 422 `career_unavailable`; telefone já usado → 409 `phone_taken`; `nickname: 'B'` → 422 `invalid_onboarding`; register Google com e-mail novo, logout, `POST /auth/oauth/google { email }` → mesmo `user.id`; `POST /onboarding/complete` de usuário OAuth sem onboarding → 200, segundo → 409 `onboarding_completed`; careers públicas com `front-end` `{ stages: [], firstTask: null }` e `back-end.firstTask.id === 'be-t1'`; `GET /onboarding/discovery` sem `weights` no corpo; `POST /onboarding/discovery { answers: 'x' }` → 422 `invalid_answers`; waitlist anônima → 200, logada duas vezes → uma linha, `back-end` → 409 `career_published`, `nope` → 404 `career_not_found`.

- [x] **Step 6: Implementar dtos, controller e `OnboardingModule` (importa `AuthModule`, `ContentModule`, `TrailModule`); registrar no `AppModule`.**
- [x] **Step 7: Rodar `npm run check`** — Expected: verde.
- [x] **Step 8: Commit** — `feat: add onboarding, discovery suggestions, waitlist and sign-up`

---

### Task 7: Ranking semanal (`ranking`)

**Files:**

- Create em `src/ranking/`: `ranking.module.ts`, `index.ts`, `ranking-board.ts` (+ teste), `domain/rank.ts` (+ teste), `interfaces/weekly-xp.repository.ts`, `repositories/prisma-weekly-xp.repository.ts`, `dtos/ranking.dto.ts`, `use-cases/get-weekly-ranking.use-case.ts` (+ teste), `controllers/ranking.controller.ts`
- Create: `test/fakes/weekly-xp-repository.ts`, `test/xp.ts`
- Test: `src/ranking/ranking.int.test.ts`

**Interfaces:**

- Consumes: `weekRange`, `previousWeekRange` (Task 3); `Trails.load` (Task 4).
- Produces (`src/ranking/index.ts`): `RankingModule`, `RankingBoard`, `RankingEntry`, `RankedWeek`.

```ts
export interface WeeklyXpRow {
  userId: string;
  nickname: string;
  xp: number;
}
export interface WeeklyXpRepository {
  totals(tx: Tx, range: { start: Date; end: Date }): Promise<WeeklyXpRow[]>;
}
export interface RankingEntry {
  position: number;
  nickname: string;
  xp: number;
  isMe: boolean;
}
export interface RankedWeek {
  top: RankingEntry[];
  me: RankingEntry;
  target: { position: number; xpNeeded: number } | null;
}
export class RankingBoard {
  weekly(
    tx: Tx,
    user: { id: string; name: string },
    week: 'current' | 'last',
    at: Date,
  ): Promise<RankedWeek>;
}
```

- `totals`: soma de `xp_events` no intervalo por usuário com soma > 0, sem `role = 'admin'`, `nickname` = `users.name`.
- `rankWeekly(rows: WeeklyXpRow[], me: { id: string; name: string }, topSize: number): RankedWeek` em `domain/rank.ts`: inclui o usuário com 0 XP se ele não estiver nas linhas; ordena por XP desc e depois `userId` asc; posições 1..n; `top` = primeiros 20; `target` = linha logo acima de mim com `xpNeeded = above.xp - me.xp + 1`, ou `null` se sou o primeiro.
- `GET /ranking/weekly?week=current|last` (padrão `current`; inválido → 422 `invalid_query`): `weeklyRankingSchema` de `W/src/features/ranking/schemas`; `resetsAt` = `weekRange(now).end.toISOString()`; `resetsInDays` = `max(1, ceil((resetsAt - now) / dia))`; `nextTaskXp` = XP da próxima tarefa da trilha ou `null` (sem matrícula também `null`).

`test/xp.ts`: `grantXp(testApp, userId: string, xp: number, occurredAt: Date): Promise<void>` (insere `xp_events` `kind: 'task'` com `sourceId: newId()`).

- [x] **Step 1: Testes de `rankWeekly`** — três linhas `[a 300, b 200, c 100]` e eu = `c` → `me.position 3`, `target { position: 2, xpNeeded: 101 }`; eu fora das linhas → `me { position: 4, xp: 0 }`; eu em primeiro → `target: null`; 25 linhas → `top.length === 20` e `me` presente mesmo fora do top; empate em XP desempata por `userId`.
- [x] **Step 2: Rodar `npm test -- src/ranking`** — Expected: FAIL. Implementar domínio, repositório, board e use-case — Expected: PASS.
- [x] **Step 3: Escrever `ranking.int.test.ts`** — três usuários com `grantXp` agora (300, 200, 50) e o logado com 100 → `top` em ordem `[300, 200, 100, 50]` com `isMe` só no próprio; `week=last` com XP gravado em `previousWeekRange(new Date()).start` mostra só esse XP; admin com 999 XP fica fora; `week=next` → 422 `invalid_query`; `resetsInDays` entre 1 e 7; `nextTaskXp: 30` para matriculado sem tarefas feitas.
- [x] **Step 4: Controller e `RankingModule` (importa `TrailModule`, exporta `RankingBoard`); registrar no `AppModule`.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add weekly ranking from the xp history`

---

### Task 8: Álbum de figurinhas (`album`)

**Files:**

- Modify: `prisma/schema.prisma`; migração `album`
- Create em `src/album/`: `album.module.ts`, `index.ts`, `album-builder.ts` (+ teste), `domain/stickers.ts` (+ teste)
- `interfaces/`: `sticker-unlock.repository.ts`, `community-facts-reader.ts`, `ai-usage-facts-reader.ts`
- `repositories/prisma-sticker-unlock.repository.ts`; `services/no-community-facts-reader.ts`, `services/no-ai-usage-facts-reader.ts`
- `dtos/album.dto.ts`; `use-cases/get-album`, `mark-sticker-seen` (+ testes); `controllers/album.controller.ts`
- Create: `test/fakes/sticker-unlock-repository.ts`
- Test: `src/album/album.int.test.ts`

**Interfaces:**

- Consumes: `USER_REPOSITORY` (Plano 1); `Trails.load` e `TaskState.perfect` (Task 4); `StudyDays.streak` (Task 3).
- Produces:

```ts
export const stickerIds = [
  'welcome',
  'first-day',
  'fire-week',
  'full-month',
  'first-task',
  'first-try',
  'stage-closed',
  'in-group',
  'first-post',
  'with-mentor',
  'resume',
  'interview',
  'trail-complete',
] as const;
export type StickerId = (typeof stickerIds)[number];
export interface StickerFacts {
  onboardingCompleted: boolean;
  hasStudyDay: boolean;
  bestStreak: number;
  completedTask: boolean;
  perfectQuiz: boolean;
  closedStage: boolean;
  completedMentorTask: boolean;
  completedTrail: boolean;
  joinedStudyRoom: boolean;
  publishedPost: boolean;
  usedResume: boolean;
  usedInterview: boolean;
}
export function unlockedBy(facts: StickerFacts): Set<StickerId>;
export interface CommunityFactsReader {
  factsOf(tx: Tx, userId: string): Promise<{ joinedStudyRoom: boolean; publishedPost: boolean }>;
}
export const COMMUNITY_FACTS_READER: unique symbol;
export interface AiUsageFactsReader {
  factsOf(tx: Tx, userId: string): Promise<{ usedResume: boolean; usedInterview: boolean }>;
}
export const AI_USAGE_FACTS_READER: unique symbol;
```

- Grupos e ordem: `W/src/mocks/album.handlers.ts:13-27`. Regras (as 13 do mock, sobre fatos reais): `welcome` ← onboarding concluído; `first-day` ← algum dia de estudo; `fire-week` ← recorde ≥ 7; `full-month` ← recorde ≥ 30; `first-task` ← alguma tarefa aprovada; `first-try` ← alguma aprovação com todas certas; `stage-closed` ← alguma etapa com todas aprovadas; `with-mentor` ← aprovou tarefa com `mentorId`; `trail-complete` ← `state.completed`; `in-group`, `first-post` ← `CommunityFactsReader`; `resume`, `interview` ← `AiUsageFactsReader`. Os adapters `No*` devolvem tudo `false` (Planos 3 e 4 trocam).
- `AlbumBuilder.sync(tx, userId, at): Promise<Album>`: calcula os fatos, grava com `unlockedAt = at` as figurinhas cuja condição é verdadeira e ainda não estão gravadas (`createMany skipDuplicates`), e monta `albumSchema` (`W/src/features/album/schemas/album.schema.ts`): `unlocked` = gravada; `isNew` = gravada e `seenAt` nulo. Figurinha gravada continua desbloqueada mesmo se a condição deixar de valer.
- Modelo `StickerUnlock` (`sticker_unlocks`): `userId` (FK cascade), `stickerId`, `unlockedAt`, `seenAt?`; `@@id([userId, stickerId])`.

Endpoints: `GET /album` → 200 `Album`; `POST /album/stickers/:stickerId/seen` → 200 `Album` (id fora de `stickerIds` → 404 `sticker_not_found`; bloqueada → nada muda).

- [x] **Step 1: Testes** — `unlockedBy` com todos os fatos `false` e `bestStreak: 0` → vazio; cada fato isolado liga exatamente a sua figurinha (tabela de 13 casos); `AlbumBuilder` com unlock gravado de `fire-week` e recorde atual 3 → continua `unlocked: true`; `sync` duas vezes não duplica gravação.
- [x] **Step 2: Rodar `npm test -- src/album`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 3: Escrever `album.int.test.ts`** — usuário onboarded → `unlockedCount: 1`, `total: 13`, `welcome` `{ unlocked: true, isNew: true }`; `seen` de `welcome` → `isNew: false`; `seen` de `fire-week` → 200 com `fire-week.unlocked: false`; `seen` de `xyz` → 404 `sticker_not_found`; após concluir `be-t1` com 3 certas → `first-day`, `first-task`, `first-try` desbloqueadas; após `be-t2` → `stage-closed` e `with-mentor`.
- [x] **Step 4: Controller e `AlbumModule` (importa `AuthModule`, `TrailModule`, `ProgressModule`; provê os dois `No*` nos tokens); registrar no `AppModule`.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add sticker album with persisted unlocks`

---

### Task 9: `GET /me/summary` parcial (`shell`)

**Files:**

- Create em `src/shell/`: `shell.module.ts`, `index.ts`, `dtos/summary.dto.ts`, `use-cases/get-shell-summary.use-case.ts` (+ teste), `controllers/shell.controller.ts`
- Test: `src/shell/shell.int.test.ts`

**Interfaces:**

- Consumes: `USER_REPOSITORY`, `PLAN_TIER_READER` (Plano 1); `XpLedger.totals`, `StudyDays.streak` (Task 3); `Trails.require` (Task 4); `RankingBoard.weekly` (Task 7); `productRules`.
- Produces: `GET /me/summary` → 200 `shellSummarySchema` (`W/src/features/shell/schemas/summary.schema.ts`); 409 `onboarding_required`; 401.

Campos: `user` = `{ name, avatarUrl: null }`; `career` da matrícula; `streak` = `{ current, record, atRisk: current > 0 && !countedToday }`; `xp` = `{ total, weekly, level, progressPercent, toNextLevel }`; `nextTask` = `{ id, headline, minutes, xp }` da próxima tarefa ou `null`; `studyRoom: null`; `ranking.top` = 3 primeiros da semana atual que não sou eu (sem `isMe`), `ranking.me` = `{ position, nickname, xp }`; `plan` = `{ tier, aiMonthlyLimit: tier === 'paid' ? 10 : 1 }`; `unreadNotifications: 0`.

- [x] **Step 1: Teste unitário com fakes** — streak 4 sem atividade hoje → `atRisk: true`; com atividade hoje → `false`; streak 0 → `false`; `ranking.top` nunca contém o próprio usuário e tem no máximo 3; plano `paid` no fake → `aiMonthlyLimit: 10`.
- [x] **Step 2: Rodar `npm test -- src/shell`** — Expected: FAIL. Implementar — Expected: PASS.
- [x] **Step 3: Escrever `shell.int.test.ts`** — usuário novo onboarded → `{ career: { id: 'back-end' }, xp: { total: 0, level: 1 }, nextTask: { id: 'be-t1', xp: 30 }, studyRoom: null, plan: { tier: 'free', aiMonthlyLimit: 1 }, unreadNotifications: 0 }`; após concluir `be-t1` → `xp.total 30`, `xp.weekly 30`, `nextTask.id 'be-t2'`, `streak.current 1`, `atRisk false`; sem matrícula → 409 `onboarding_required`; sem cookie → 401.
- [x] **Step 4: Controller e `ShellModule` (importa `AuthModule`, `TrailModule`, `ProgressModule`, `RankingModule`); registrar no `AppModule`.**
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: add partial shell summary`

---

### Task 10: Seed de progresso, documentação e ADR

**Files:**

- Create: `src/database/seed-all.ts`, `src/database/seed-progress.ts`, `src/database/seed-competitors.ts`
- Modify: `src/database/seed.ts` (só chama `seedAll`), `src/database/seed-users.ts`
- Create: `docs/adr/0002-derived-progress.md`
- Modify: `CLAUDE.md`, `docs/superpowers/plans/2026-10-21-nortly-api-roadmap.md`
- Test: `src/database/seed-all.int.test.ts`

**Interfaces:**

- Consumes: `seedMentors`, `seedContent` (Task 2); `OnboardingWriter.apply` (Task 6); `CompleteTaskUseCase` (Task 5); `CompleteTimerUseCase` (Task 3); `RecommendationFeedbackRepository` (Task 4).
- Produces: `seedAll(tx: Tx, hasher: PasswordHasher, now: Date): Promise<void>`.

O seed monta as classes com `new` (categoria `seed`) sobre os repositórios Prisma, um `SeedClock` mutável (implementa `Clock`) e `{ transaction: (fn) => fn(tx) }` no lugar do `DatabaseService`, e **reproduz** o histórico chamando os use-cases reais com o relógio posicionado em cada momento. Assim XP, nível, streak, bônus e ranking saem das mesmas regras da API. Nenhum momento reproduzido é posterior a `now`.

- Ana (`ana@nortly.dev`): onboarding via `OnboardingWriter` (apelido `Ana`, `level: 'tried-alone'`, `startingPoint: 'other-area'`, `knowsGoal: true`, `reminderTime: '19:30'`, carreira `back-end`, telefone `+5511999990000`). Dias de estudo (SP): sequência de 12 dias terminando 30 dias antes de hoje e sequência de 6 dias terminando ontem. Às 19:30 SP de cada dia, uma ação: na primeira sequência, uma tarefa por dia nos dias 1–7 (as 5 da etapa 1 e as 2 primeiras da etapa 2) e timer de 900 s nos dias 8–12; na segunda, tarefas nos dias 1, 3, 5 e 6 (as 2 últimas da etapa 2 e as 2 primeiras da etapa 3) e timer nos dias 2 e 4. Tarefas alternam 3 de 3 e 2 de 3 certas, começando por 3 de 3. Resultado esperado: etapa atual 3, `streak.current 6`, `record 12`, `countedToday false`, um bônus de 7 dias no histórico.
- Mentores (Task 2): onboarding no `back-end` sem progresso.
- 20 concorrentes (apelidos de `W/src/mocks/db/ranking.ts` sem o último, `<slug>@nortly.dev`, senha `nortly123`), carreiras em rodízio `back-end`, `cloud`, `dados`. O concorrente `i` (0..19) conclui `max(1, 12 - floor(i / 2))` tarefas na semana passada e `max(0, 10 - floor(i / 2))` nesta semana (momentos em ordem cronológica, espalhados uniformemente dentro de cada semana; na semana atual, entre o início dela e `now`).
- Concorrentes de índice par marcam "ajudou" nas recomendações das etapas 1 e 2 do `back-end`.
- `seedUsers` deixa de marcar `onboardingCompletedAt` na Ana (o `OnboardingWriter` marca). Mentores e concorrentes recebem telefones únicos `+55119999901NN` (NN = índice com dois dígitos).
- Admin continua como hoje (sem matrícula). Mensagem final do seed lista Ana, admin, mentores e a senha.

- [x] **Step 1: Escrever `seed-all.int.test.ts`** (`createTestApp()`, `seedAll` num `PrismaClient` apontado para `testApp.databaseUrl`, depois HTTP)

```ts
it('leaves Ana in the middle of the back-end trail with a streak at risk', async () => {
  const agent = await signIn(testApp, 'ana@nortly.dev');
  expect((await agent.get('/trail').expect(200)).body.stage).toMatchObject({
    index: 3,
    tasksDone: 2,
  });
  const progress = (await agent.get('/progress').expect(200)).body;
  expect(progress.streak).toEqual({ current: 6, record: 12, countedToday: false });
  expect(progress.history.some((h: { kind: string }) => h.kind === 'bonus')).toBe(true);
  expect((await agent.get('/me/summary').expect(200)).body.streak.atRisk).toBe(true);
});

it('builds a real weekly ranking for last week', async () => {
  const agent = await signIn(testApp, 'ana@nortly.dev');
  const ranking = (await agent.get('/ranking/weekly?week=last').expect(200)).body;
  expect(ranking.top).toHaveLength(20);
  expect(new Set(ranking.top.map((e: { xp: number }) => e.xp)).size).toBeGreaterThan(5);
});
```

E ainda: recomendação de `servidores-e-apis` com `helpedCount: 10`; um concorrente qualquer faz login e abre `/trail`.

- [x] **Step 2: Rodar `npm run test:int -- src/database/seed-all`** — Expected: FAIL. Implementar `seed-all.ts`, `seed-progress.ts`, `seed-competitors.ts` — Expected: PASS.
- [x] **Step 3: Rodar `npm run db:seed` duas vezes seguidas** — Expected: sucesso nas duas (o truncate zera tudo).
- [x] **Step 4: Documentação**
  - `docs/adr/0002-derived-progress.md` (status aceito): progresso derivado de fatos em modo append (`task_attempts`, `xp_events` com único `(user_id, kind, source_id)`, `study_activities`), idempotência por `ON CONFLICT DO NOTHING`, comunicação entre módulos por helpers da raiz exportados no `index.ts`, leitura cruzada de tabelas permitida só em repositório, seed por reprodução dos use-cases, waitlist anônima não gravada, compartilhar figurinha adiado para o Plano 3.
  - `CLAUDE.md`: módulos novos e o grafo de dependências (`content` ← `trail` → `progress`; `onboarding` → `auth`, `content`, `trail`; `ranking`, `album`, `shell`); portas `CommunityFactsReader` e `AiUsageFactsReader` em "Portas com adapter fake"; `test/catalog.ts`, `test/trail.ts`, `test/xp.ts` em "Testes"; usuários do seed (Ana, admin, mentores, concorrentes) no comando `db:seed`.
  - Roadmap: linha do Plano 2 com o caminho deste plano e "concluído"; Plano 3 cita que `CommunityFactsReader`, `studyRoom`/`unreadNotifications` do summary, privacidade no ranking e o compartilhamento de figurinha entram lá; Plano 4 cita o `AiUsageFactsReader`.
- [x] **Step 5: Rodar `npm run check`** — Expected: verde.
- [x] **Step 6: Commit** — `feat: seed demo progress, competitors and document derived progress`
