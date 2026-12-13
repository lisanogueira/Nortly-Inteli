import { createTestDatabase, type TestDatabase } from '../../../test/postgres';
import { newId } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import type { ResumeAnalysisRecord } from '../interfaces/resume-analysis.repository';
import { PrismaResumeAnalysisRepository } from './prisma-resume-analysis.repository';

let db: TestDatabase;
let database: DatabaseService;
let userId: string;
const repository = new PrismaResumeAnalysisRepository();

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  userId = newId();
  await database.transaction((tx) =>
    tx.user.create({
      data: { id: userId, email: 'ana@nortly.dev', name: 'Ana', provider: 'email' },
    }),
  );
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function record(overrides: Partial<ResumeAnalysisRecord> = {}): ResumeAnalysisRecord {
  return {
    id: newId(),
    userId,
    score: 70,
    suggestions: [
      {
        id: 's1',
        priority: 'high',
        title: 'Título',
        body: 'Corpo',
        quote: 'Automatizei relatórios',
        rewrite: 'Automatizei 12 relatórios',
      },
    ],
    verdict: 'Bom começo',
    gaps: [{ skill: 'SQL', stageId: 'be-s1' }],
    jobMatch: {
      keywordCoverage: 60,
      missingRequired: ['Docker'],
      termsToAdopt: [{ from: 'banco', to: 'PostgreSQL' }],
    },
    atsChecks: [{ id: 'email', ok: true, message: 'Email encontrado' }],
    modelId: 'model-1',
    careerId: 'eixo-prova',
    withJobDescription: true,
    createdAt: new Date('2026-10-01T10:00:00Z'),
    ...overrides,
  };
}

async function insertLegacyRow(createdAt: Date): Promise<string> {
  const id = newId();
  await database.transaction((tx) =>
    tx.resumeAnalysis.create({
      data: {
        id,
        userId,
        score: 40,
        suggestions: [{ id: 'old', priority: 'low', title: 'Antigo', body: 'Corpo antigo' }],
        createdAt,
      },
    }),
  );
  return id;
}

it('round-trips suggestions with quote and rewrite', async () => {
  const saved = record();
  await database.transaction((tx) => repository.create(tx, saved));
  const found = await database.transaction((tx) => repository.latest(tx, userId));
  expect(found).toEqual(saved);
});

it('latest ignores rows without modelId', async () => {
  const withModel = record({ createdAt: new Date('2026-10-01T10:00:00Z') });
  await database.transaction((tx) => repository.create(tx, withModel));
  await insertLegacyRow(new Date('2026-10-02T10:00:00Z'));
  const found = await database.transaction((tx) => repository.latest(tx, userId));
  expect(found?.id).toBe(withModel.id);
});

it('latest is null when only legacy rows exist', async () => {
  await insertLegacyRow(new Date('2026-10-02T10:00:00Z'));
  expect(await database.transaction((tx) => repository.latest(tx, userId))).toBeNull();
});

it('reads a legacy row with empty new fields', async () => {
  const legacyId = await insertLegacyRow(new Date('2026-10-02T10:00:00Z'));
  const found = await database.transaction(async (tx) => {
    await tx.resumeAnalysis.update({ where: { id: legacyId }, data: { modelId: 'legacy-model' } });
    return repository.latest(tx, userId);
  });
  expect(found).toMatchObject({
    id: legacyId,
    verdict: null,
    gaps: [],
    atsChecks: [],
    jobMatch: null,
    careerId: null,
    withJobDescription: null,
    suggestions: [{ id: 'old', title: 'Antigo', body: 'Corpo antigo', quote: null, rewrite: null }],
  });
});

it('previousComparable matches career and job kind before the date', async () => {
  const first = record({
    careerId: 'eixo-prova',
    withJobDescription: false,
    createdAt: new Date('2026-10-01T10:00:00Z'),
  });
  const second = record({
    careerId: 'eixo-prova',
    withJobDescription: true,
    createdAt: new Date('2026-10-02T10:00:00Z'),
  });
  const third = record({
    careerId: 'simulado-adaptativo',
    withJobDescription: false,
    createdAt: new Date('2026-10-03T10:00:00Z'),
  });
  await database.transaction(async (tx) => {
    for (const saved of [first, second, third]) await repository.create(tx, saved);
  });
  await insertLegacyRow(new Date('2026-10-03T12:00:00Z'));
  const found = await database.transaction((tx) =>
    repository.previousComparable(tx, {
      userId,
      careerId: 'eixo-prova',
      withJobDescription: false,
      before: new Date('2026-10-04T10:00:00Z'),
    }),
  );
  expect(found?.id).toBe(first.id);
});

it('previousComparable excludes rows at or after the date', async () => {
  const saved = record({ createdAt: new Date('2026-10-01T10:00:00Z') });
  await database.transaction((tx) => repository.create(tx, saved));
  const found = await database.transaction((tx) =>
    repository.previousComparable(tx, {
      userId,
      careerId: 'eixo-prova',
      withJobDescription: true,
      before: new Date('2026-10-01T10:00:00Z'),
    }),
  );
  expect(found).toBeNull();
});
