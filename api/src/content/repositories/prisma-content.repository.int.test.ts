import { seedTestCatalogWith } from '../../../test/catalog';
import { publishSecondRevisionWith } from '../../../test/catalog-revisions';
import { createTestDatabase, type TestDatabase } from '../../../test/postgres';
import { DatabaseService } from '../../database/database.service';
import { initialRevisionId } from '../domain/initial-revision';
import { PrismaCatalogRevisionRepository } from './prisma-catalog-revision.repository';
import { PrismaContentRepository } from './prisma-content.repository';

let db: TestDatabase;
let database: DatabaseService;
const repository = new PrismaContentRepository();
const revisions = new PrismaCatalogRevisionRepository();

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  await seedTestCatalogWith(database);
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

it('lists careers by position with stages by index and tasks by position', async () => {
  const careers = await database.transaction((tx) => repository.listCareers(tx));
  expect(careers.map((c) => c.id)).toEqual(['eixo-prova', 'eixo-perfil', 'simulado-adaptativo']);
  expect(careers[0]?.stages.map((s) => s.tasks.map((t) => t.id))).toEqual([
    ['be-t1', 'be-t2'],
    ['be-t3', 'be-t4'],
  ]);
  expect(careers[2]).toMatchObject({ published: false, totalStages: 6, stages: [] });
});

it('finds a task with its quiz, career and mentor name', async () => {
  const task = await database.transaction((tx) => repository.findTask(tx, 'be-t2'));
  expect(task).toMatchObject({
    careerId: 'eixo-prova',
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

it('finds a career by id and returns null for an unknown one', async () => {
  const career = await database.transaction((tx) => repository.findCareer(tx, 'eixo-perfil'));
  expect(career?.stages.map((s) => s.id)).toEqual(['cl-s1']);
  expect(await database.transaction((tx) => repository.findCareer(tx, 'nope'))).toBeNull();
});

it('returns null for an unknown task and empty resources for a bare stage', async () => {
  expect(await database.transaction((tx) => repository.findTask(tx, 'nope'))).toBeNull();
  expect(await database.transaction((tx) => repository.findStageResources(tx, 'be-s2'))).toEqual({
    materials: [],
    certifications: [],
    recommendation: null,
  });
});

it('returns the stage resources with the mentor recommendation', async () => {
  const resources = await database.transaction((tx) => repository.findStageResources(tx, 'be-s1'));
  expect(resources.materials).toHaveLength(1);
  expect(resources.certifications).toHaveLength(1);
  expect(resources.recommendation).toMatchObject({ mentorName: 'Carla Menezes' });
});

it('parses discovery weights', async () => {
  const questions = await database.transaction((tx) => repository.listDiscoveryQuestions(tx));
  expect(questions[0]?.options[0]?.weights).toEqual({ 'eixo-prova': 2, 'eixo-perfil': 1 });
});

describe('catalog revisions', () => {
  it('reads the current revision by default and carries its id', async () => {
    const career = await database.transaction((tx) => repository.findCareer(tx, 'eixo-prova'));
    expect(career).toMatchObject({
      revisionId: initialRevisionId('eixo-prova'),
      summary: 'Resumo back-end',
      totalStages: 2,
    });
    expect(career?.stages.map((stage) => stage.id)).toEqual(['be-s1', 'be-s2']);
  });

  it('answers only the stages of the current revision', async () => {
    const second = await publishSecondRevisionWith(database);
    const current = await database.transaction((tx) => repository.findCareer(tx, 'eixo-prova'));
    expect(current?.revisionId).toBe(second.revisionId);
    expect(current?.stages.map((stage) => stage.id)).toEqual([second.stageId]);
    expect(current).toMatchObject({ summary: 'Resumo da revisão 2', totalStages: 1 });
  });

  it('lists careers with the stages of the current revision', async () => {
    const second = await publishSecondRevisionWith(database);
    const careers = await database.transaction((tx) => repository.listCareers(tx));
    expect(careers.map((career) => [career.id, career.stages.map((stage) => stage.id)])).toEqual([
      ['eixo-prova', [second.stageId]],
      ['eixo-perfil', ['cl-s1']],
      ['simulado-adaptativo', []],
    ]);
  });

  it('finds and lists revisions newest first', async () => {
    const second = await publishSecondRevisionWith(database);
    const found = await database.transaction((tx) => revisions.findRevision(tx, second.revisionId));
    expect(found).toMatchObject({
      careerId: 'eixo-prova',
      number: 2,
      status: 'published',
      basedOnRevisionId: initialRevisionId('eixo-prova'),
    });
    expect(await database.transaction((tx) => revisions.findRevision(tx, 'nope'))).toBeNull();
    const listed = await database.transaction((tx) => revisions.listRevisions(tx, 'eixo-prova'));
    expect(listed.map((revision) => [revision.number, revision.status])).toEqual([
      [2, 'published'],
      [1, 'superseded'],
    ]);
    expect(
      await database.transaction((tx) => revisions.listRevisions(tx, 'simulado-adaptativo')),
    ).toEqual([]);
  });

  it('loads the full content of a revision with correct options and resources', async () => {
    const content = await database.transaction((tx) =>
      revisions.findRevisionContent(tx, initialRevisionId('eixo-prova')),
    );
    expect(content).toMatchObject({
      careerId: 'eixo-prova',
      summary: 'Resumo back-end',
      dayToDay: ['APIs', 'Bancos'],
    });
    expect(content?.stages.map((stage) => stage.id)).toEqual(['be-s1', 'be-s2']);
    const task = content?.stages[0]?.tasks[1];
    expect(task).toMatchObject({ id: 'be-t2', xp: 40, mentorId: '01testmentorcarla0000000000' });
    expect(task?.questions).toHaveLength(3);
    expect(task?.questions[0]).toMatchObject({
      correctOptionId: 'be-t2-q1-o2',
      options: [
        { id: 'be-t2-q1-o1', label: 'Opção 1' },
        { id: 'be-t2-q1-o2', label: 'Opção 2' },
        { id: 'be-t2-q1-o3', label: 'Opção 3' },
      ],
    });
    expect(content?.stages[0]?.materials).toHaveLength(1);
    expect(content?.stages[0]?.certifications).toHaveLength(1);
    expect(content?.stages[0]?.recommendation).toMatchObject({
      mentorId: '01testmentorcarla0000000000',
    });
    expect(content?.stages[1]?.recommendation).toBeNull();
    expect(
      await database.transaction((tx) => revisions.findRevisionContent(tx, 'nope')),
    ).toBeNull();
  });
});

it('returns the lineage of stages and tasks', async () => {
  const career = await database.transaction((tx) => repository.findCareer(tx, 'eixo-prova'));
  expect(career?.stages.map((stage) => [stage.id, stage.lineageId])).toEqual([
    ['be-s1', 'be-s1'],
    ['be-s2', 'be-s2'],
  ]);
  expect(career?.stages[0]?.tasks.map((task) => task.lineageId)).toEqual(['be-t1', 'be-t2']);
});
