import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { initialRevisionId } from '../content/domain/initial-revision';
import { PrismaContentRepository } from '../content/repositories/prisma-content.repository';
import { DatabaseService } from './database.service';
import { seedCatalog, seedContent } from './seed-content';
import { seedMentors } from './seed-mentors';

let db: TestDatabase;
let database: DatabaseService;
const repository = new PrismaContentRepository();

beforeAll(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  await database.transaction(async (tx) => {
    const mentors = await seedMentors(tx, 'hash');
    await seedContent(tx, mentors);
  });
});

afterAll(async () => {
  await database.end();
  await db.drop();
});

function listCareers() {
  return database.transaction((tx) => repository.listCareers(tx));
}

it('seeds three published careers and an unpublished front-end', async () => {
  const careers = await listCareers();
  expect(careers.map((c) => [c.id, c.published, c.stages.length, c.totalStages])).toEqual([
    ['eixo-prova', true, 6, 6],
    ['eixo-perfil', true, 6, 6],
    ['eixo-projeto', true, 5, 5],
    ['simulado-adaptativo', false, 0, 6],
  ]);
});

it('gives every stage 4 to 6 tasks with xp 30-60 and three answerable questions', async () => {
  const careers = await listCareers();
  for (const career of careers.filter((c) => c.published)) {
    for (const stage of career.stages) {
      expect(stage.tasks.length).toBeGreaterThanOrEqual(4);
      expect(stage.tasks.length).toBeLessThanOrEqual(6);
      for (const outline of stage.tasks) {
        const task = await database.transaction((tx) => repository.findTask(tx, outline.id));
        expect(outline.xp).toBeGreaterThanOrEqual(30);
        expect(outline.xp).toBeLessThanOrEqual(60);
        expect(task?.questions).toHaveLength(3);
        for (const question of task?.questions ?? []) {
          expect(question.options).toHaveLength(3);
          expect(question.options.map((o) => o.id)).toContain(question.correctOptionId);
        }
      }
    }
  }
});

it('never shares stage or task ids between careers and gives each stage resources', async () => {
  const careers = await listCareers();
  const stages = careers.flatMap((c) => c.stages);
  const tasks = stages.flatMap((s) => s.tasks);
  expect(new Set(stages.map((s) => s.id)).size).toBe(stages.length);
  expect(new Set(tasks.map((t) => t.id)).size).toBe(tasks.length);
  for (const stage of stages) {
    const resources = await database.transaction((tx) =>
      repository.findStageResources(tx, stage.id),
    );
    expect(resources.materials.length).toBeGreaterThanOrEqual(1);
    expect(resources.certifications.length).toBeGreaterThanOrEqual(1);
    expect(resources.recommendation).not.toBeNull();
  }
});

it('keeps the back-end introduction verbatim from the mock', async () => {
  const careers = await listCareers();
  const intro = careers[0]?.stages[0];
  expect(intro?.id).toBe('aritmetica-e-logica');
  expect(intro?.tasks.map((t) => [t.id, t.xp])).toEqual([
    ['porcentagem-e-proporcao', 30],
    ['raciocinio-logico', 40],
    ['seu-primeiro-servidor', 50],
    ['pratica-rapida', 60],
    ['apis-rest', 60],
  ]);
  const quick = await database.transaction((tx) => repository.findTask(tx, 'pratica-rapida'));
  expect(quick?.mentorName).toBe('Carla Menezes');
  const resources = await database.transaction((tx) =>
    repository.findStageResources(tx, 'aritmetica-e-logica'),
  );
  expect(resources.recommendation?.mentorName).toBe('Carla Menezes');
  expect(resources.materials).toHaveLength(4);
});

it('seeds the six discovery questions with four options each', async () => {
  const questions = await database.transaction((tx) => repository.listDiscoveryQuestions(tx));
  expect(questions.map((q) => q.id)).toEqual(['d1', 'd2', 'd3', 'd4', 'd5', 'd6']);
  for (const question of questions) expect(question.options).toHaveLength(4);
});

it('gives every career with stages a published revision 1 and links its stages', async () => {
  const state = await database.transaction(async (tx) => ({
    careers: await tx.career.findMany({ orderBy: { position: 'asc' } }),
    revisions: await tx.catalogRevision.findMany({ orderBy: { careerId: 'asc' } }),
    stages: await tx.stage.findMany(),
  }));
  expect(state.revisions.map((row) => [row.careerId, row.number, row.status])).toEqual([
    ['eixo-prova', 1, 'published'],
    ['eixo-perfil', 1, 'published'],
    ['eixo-projeto', 1, 'published'],
  ]);
  expect(state.careers.map((career) => [career.id, career.currentRevisionId])).toEqual([
    ['eixo-prova', initialRevisionId('eixo-prova')],
    ['eixo-perfil', initialRevisionId('eixo-perfil')],
    ['eixo-projeto', initialRevisionId('eixo-projeto')],
    ['simulado-adaptativo', null],
  ]);
  for (const stage of state.stages) {
    expect(stage.revisionId).toBe(initialRevisionId(stage.careerId));
  }
  for (const revision of state.revisions) {
    const career = state.careers.find((entry) => entry.id === revision.careerId);
    expect(revision).toMatchObject({
      summary: career?.summary,
      dayToDay: career?.dayToDay,
      totalStages: career?.totalStages,
    });
  }
});

it('repeats the catalog seed without duplicating revisions, stages or tasks', async () => {
  const count = () =>
    database.transaction(async (tx) => [
      await tx.catalogRevision.count(),
      await tx.stage.count(),
      await tx.task.count(),
    ]);
  const before = await count();
  await database.transaction((tx) => seedCatalog(tx));
  expect(await count()).toEqual(before);
});
