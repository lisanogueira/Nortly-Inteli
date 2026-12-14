import { Client } from 'pg';
import {
  applyMigration,
  createEmptyDatabase,
  migrateBefore,
  migrationNamed,
  runSql,
} from '../../test/migrations';
import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { newId } from '../common/ids';
import { DatabaseService } from './database.service';

let db: TestDatabase;
let service: DatabaseService;

beforeEach(async () => {
  db = await createTestDatabase();
  service = new DatabaseService({ DATABASE_URL: db.url });
});

afterEach(async () => {
  await service.end();
  await db.drop();
});

async function select(url: string, sql: string): Promise<Record<string, unknown>[]> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const result = await client.query<Record<string, unknown>>(sql);
    return result.rows;
  } finally {
    await client.end();
  }
}

const legacyCatalog = `
  insert into users (id, email, name, provider, updated_at) values
    ('u1', 'ana@nortly.dev', 'Ana', 'email', now()),
    ('u2', 'bia@nortly.dev', 'Bia', 'email', now());
  insert into careers (id, name, published, summary, day_to_day, total_stages, position) values
    ('eixo-perfil', 'Cloud', true, 'Resumo cloud', '{"Deploy","Infra"}', 2, 1),
    ('eixo-prova', 'Back-end', true, 'Resumo back', '{"APIs"}', 1, 2),
    ('simulado-adaptativo', 'Front-end', false, 'Resumo front', '{}', 0, 3);
  insert into stages (id, career_id, index, title, description) values
    ('cl-s1', 'eixo-perfil', 1, 'Fundamentos', 'Base'),
    ('cl-s2', 'eixo-perfil', 2, 'Redes', 'Redes'),
    ('be-s1', 'eixo-prova', 1, 'APIs', 'APIs');
  insert into tasks (id, stage_id, position, title, topic, headline, xp, minutes, reading_minutes, reading) values
    ('cl-t1', 'cl-s1', 1, 'Tarefa 1', 'Tópico', 'Resumo', 40, 10, 3, '{"Leitura"}'),
    ('be-t1', 'be-s1', 1, 'Tarefa 2', 'Tópico', 'Resumo', 50, 12, 3, '{"Leitura"}');
  insert into task_attempts (id, user_id, task_id, correct_count, total, passed, attempted_at) values
    ('a1', 'u1', 'cl-t1', 3, 3, true, '2026-10-01T12:00:00Z'),
    ('a2', 'u2', 'be-t1', 1, 3, false, '2026-10-02T12:00:00Z');
  insert into trail_enrollments (user_id, career_id, enrolled_at) values
    ('u1', 'eixo-perfil', '2026-09-01T12:00:00Z'),
    ('u2', 'eixo-prova', '2026-09-02T12:00:00Z');
`;

const catalogRows = [
  'select * from stages order by id',
  'select * from tasks order by id',
  'select * from task_attempts order by id',
];

function withoutRevision(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  return rows.map((row) =>
    Object.fromEntries(Object.entries(row).filter(([column]) => column !== 'revision_id')),
  );
}

describe('catalog revisions migration', () => {
  it('backfills revision 1 per career with stages and links stages and enrollments', async () => {
    const legacy = await createEmptyDatabase();
    const legacyService = new DatabaseService({ DATABASE_URL: legacy.url });
    try {
      const migration = migrationNamed('catalog_revisions');
      await migrateBefore(legacy.url, migration);
      await runSql(legacy.url, legacyCatalog);
      const before = await Promise.all(catalogRows.map((sql) => select(legacy.url, sql)));
      await applyMigration(legacy.url, migration);
      const after = await Promise.all(catalogRows.map((sql) => select(legacy.url, sql)));
      expect(after.map(withoutRevision)).toEqual(before.map(withoutRevision));
      const state = await legacyService.transaction(async (tx) => ({
        revisions: await tx.catalogRevision.findMany({ orderBy: { careerId: 'asc' } }),
        careers: await tx.career.findMany({ orderBy: { position: 'asc' } }),
        drafts: await tx.catalogDraft.count(),
      }));
      expect(state.revisions.map((row) => [row.careerId, row.number, row.status])).toEqual([
        ['eixo-perfil', 1, 'published'],
        ['eixo-prova', 1, 'published'],
      ]);
      expect(state.revisions.find((row) => row.careerId === 'eixo-perfil')).toMatchObject({
        summary: 'Resumo cloud',
        dayToDay: ['Deploy', 'Infra'],
        totalStages: 2,
        basedOnRevisionId: null,
        sourceMentorTrailId: null,
        publishedBy: null,
      });
      const revisionOf = new Map(state.revisions.map((row) => [row.careerId, row.id]));
      expect(state.careers.map((career) => career.currentRevisionId)).toEqual([
        revisionOf.get('eixo-perfil'),
        revisionOf.get('eixo-prova'),
        null,
      ]);
      const stages = await select(legacy.url, 'select career_id, revision_id from stages');
      for (const stage of stages) {
        expect(stage['revision_id']).toBe(revisionOf.get(String(stage['career_id'])));
      }
      const enrollments = await select(
        legacy.url,
        'select revision_id from trail_enrollments order by user_id',
      );
      expect(enrollments.map((row) => row['revision_id'])).toEqual([
        revisionOf.get('eixo-perfil'),
        revisionOf.get('eixo-prova'),
      ]);
      expect(state.drafts).toBe(0);
    } finally {
      await legacyService.end();
      await legacy.drop();
    }
  });

  it('gives a revision to a career that only has enrollments', async () => {
    const legacy = await createEmptyDatabase();
    try {
      const migration = migrationNamed('catalog_revisions');
      await migrateBefore(legacy.url, migration);
      await runSql(
        legacy.url,
        `insert into users (id, email, name, provider, updated_at) values
           ('u1', 'ana@nortly.dev', 'Ana', 'email', now());
         insert into careers (id, name, published, summary, day_to_day, total_stages, position) values
           ('simulado-adaptativo', 'Front-end', true, 'Resumo', '{}', 0, 1);
         insert into trail_enrollments (user_id, career_id, enrolled_at) values
           ('u1', 'simulado-adaptativo', now());`,
      );
      await applyMigration(legacy.url, migration);
      const enrollments = await select(
        legacy.url,
        "select revision_id from trail_enrollments where user_id = 'u1'",
      );
      expect(enrollments[0]?.['revision_id']).not.toBeNull();
    } finally {
      await legacy.drop();
    }
  });
});

describe('catalog revisions schema', () => {
  async function career() {
    return service.transaction((tx) =>
      tx.career.create({
        data: {
          id: 'eixo-perfil',
          name: 'Cloud',
          published: true,
          summary: 'Resumo',
          dayToDay: [],
          totalStages: 1,
          position: 1,
        },
      }),
    );
  }

  const revision = (careerId: string, number: number) => ({
    id: newId(),
    careerId,
    number,
    summary: 'Resumo',
    dayToDay: [],
    totalStages: 1,
    status: 'published' as const,
    publishedAt: new Date(),
  });

  it('allows one revision number per career', async () => {
    const { id } = await career();
    await service.transaction((tx) => tx.catalogRevision.create({ data: revision(id, 1) }));
    await expect(
      service.transaction((tx) => tx.catalogRevision.create({ data: revision(id, 1) })),
    ).rejects.toThrow();
    await expect(
      service.transaction((tx) => tx.catalogRevision.create({ data: revision(id, 2) })),
    ).resolves.toBeDefined();
  });

  it('lets two revisions of a career hold stages with the same index', async () => {
    const { id } = await career();
    const first = await service.transaction((tx) =>
      tx.catalogRevision.create({ data: revision(id, 1) }),
    );
    const second = await service.transaction((tx) =>
      tx.catalogRevision.create({ data: revision(id, 2) }),
    );
    const stage = (revisionId: string, index: number) => ({
      id: newId(),
      lineageId: newId(),
      careerId: id,
      revisionId,
      index,
      title: 'Etapa',
      description: 'Descrição',
    });
    await service.transaction((tx) => tx.stage.create({ data: stage(first.id, 1) }));
    await service.transaction((tx) => tx.stage.create({ data: stage(second.id, 1) }));
    await expect(
      service.transaction((tx) => tx.stage.create({ data: stage(second.id, 1) })),
    ).rejects.toThrow();
  });

  it('keeps one draft per mentor trail', async () => {
    const { id } = await career();
    const user = await service.transaction((tx) =>
      tx.user.create({
        data: { id: newId(), email: 'a@nortly.dev', name: 'A', provider: 'email' },
      }),
    );
    const trail = await service.transaction((tx) =>
      tx.mentorTrail.create({
        data: {
          id: newId(),
          mentorId: user.id,
          name: 'Trilha',
          careerId: id,
          steps: ['A'],
          status: 'approved',
          submittedAt: new Date(),
        },
      }),
    );
    const draft = () => ({
      id: newId(),
      careerId: id,
      sourceMentorTrailId: trail.id,
      content: {},
      createdBy: 'staff',
      updatedBy: 'staff',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await service.transaction((tx) => tx.catalogDraft.create({ data: draft() }));
    await expect(
      service.transaction((tx) => tx.catalogDraft.create({ data: draft() })),
    ).rejects.toThrow();
  });
});

describe('catalog revisions contraction migration', () => {
  const contract = () => migrationNamed('catalog_revisions_contract');

  const beforeContraction = `
    insert into users (id, email, name, provider, updated_at) values
      ('u1', 'ana@nortly.dev', 'Ana', 'email', now());
    insert into careers (id, name, published, summary, day_to_day, total_stages, position) values
      ('eixo-perfil', 'Cloud', true, 'Resumo', '{}', 1, 1);
    insert into catalog_revisions (id, career_id, number, summary, day_to_day, total_stages, status, published_at) values
      ('rev-1', 'eixo-perfil', 1, 'Resumo', '{}', 1, 'published', now());
    update careers set current_revision_id = 'rev-1' where id = 'eixo-perfil';
  `;

  it('fills leftover null rows with the current revision and makes the column required', async () => {
    const legacy = await createEmptyDatabase();
    try {
      await migrateBefore(legacy.url, contract());
      await runSql(
        legacy.url,
        `${beforeContraction}
         insert into stages (id, career_id, revision_id, index, title, description) values
           ('s-null', 'eixo-perfil', null, 1, 'Etapa', 'Descrição');
         insert into trail_enrollments (user_id, career_id, revision_id, enrolled_at) values
           ('u1', 'eixo-perfil', null, now());`,
      );
      await applyMigration(legacy.url, contract());
      const stages = await select(legacy.url, "select revision_id from stages where id = 's-null'");
      const enrollments = await select(
        legacy.url,
        "select revision_id from trail_enrollments where user_id = 'u1'",
      );
      expect(stages[0]?.['revision_id']).toBe('rev-1');
      expect(enrollments[0]?.['revision_id']).toBe('rev-1');
      await expect(
        runSql(
          legacy.url,
          `insert into stages (id, career_id, revision_id, index, title, description) values
             ('s-bad', 'eixo-perfil', null, 2, 'Etapa', 'Descrição');`,
        ),
      ).rejects.toThrow();
      await expect(
        runSql(
          legacy.url,
          `insert into users (id, email, name, provider, updated_at) values
             ('u2', 'bia@nortly.dev', 'Bia', 'email', now());
           insert into trail_enrollments (user_id, career_id, revision_id, enrolled_at) values
             ('u2', 'eixo-perfil', null, now());`,
        ),
      ).rejects.toThrow();
    } finally {
      await legacy.drop();
    }
  });

  it('refuses to run while a stage still has no revision to take', async () => {
    const legacy = await createEmptyDatabase();
    try {
      await migrateBefore(legacy.url, contract());
      await runSql(
        legacy.url,
        `insert into careers (id, name, published, summary, day_to_day, total_stages, position) values
           ('eixo-projeto', 'Dados', false, 'Resumo', '{}', 1, 1);
         insert into stages (id, career_id, revision_id, index, title, description) values
           ('s-orphan', 'eixo-projeto', null, 1, 'Etapa', 'Descrição');`,
      );
      await expect(applyMigration(legacy.url, contract())).rejects.toThrow();
    } finally {
      await legacy.drop();
    }
  });

  it('keeps one stage index per revision', async () => {
    const legacy = await createEmptyDatabase();
    try {
      await migrateBefore(legacy.url, contract());
      await runSql(
        legacy.url,
        `${beforeContraction}
         insert into stages (id, career_id, revision_id, index, title, description) values
           ('s1', 'eixo-perfil', 'rev-1', 1, 'Etapa', 'Descrição');`,
      );
      await applyMigration(legacy.url, contract());
      await expect(
        runSql(
          legacy.url,
          `insert into stages (id, career_id, revision_id, index, title, description) values
             ('s2', 'eixo-perfil', 'rev-1', 1, 'Etapa', 'Descrição');`,
        ),
      ).rejects.toThrow();
    } finally {
      await legacy.drop();
    }
  });
});
