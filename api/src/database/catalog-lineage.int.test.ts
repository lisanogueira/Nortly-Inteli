import { Client } from 'pg';
import {
  applyMigration,
  createEmptyDatabase,
  migrateBefore,
  migrationNamed,
  runSql,
} from '../../test/migrations';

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
  insert into careers (id, name, published, summary, day_to_day, total_stages, position) values
    ('eixo-perfil', 'Cloud', true, 'Resumo', '{}', 2, 1);
  insert into catalog_revisions (id, career_id, number, summary, day_to_day, total_stages, status, published_at) values
    ('rev-1', 'eixo-perfil', 1, 'Resumo', '{}', 1, 'superseded', now()),
    ('rev-2', 'eixo-perfil', 2, 'Resumo', '{}', 1, 'published', now());
  update careers set current_revision_id = 'rev-2' where id = 'eixo-perfil';
  insert into stages (id, career_id, revision_id, index, title, description) values
    ('s1', 'eixo-perfil', 'rev-1', 1, 'Etapa 1', 'Base'),
    ('s2', 'eixo-perfil', 'rev-2', 1, 'Etapa 2', 'Base');
  insert into tasks (id, stage_id, position, title, topic, headline, xp, minutes, reading_minutes, reading) values
    ('t1', 's1', 1, 'Tarefa 1', 'Tópico', 'Resumo', 40, 10, 3, '{"Leitura"}'),
    ('t2', 's2', 1, 'Tarefa 2', 'Tópico', 'Resumo', 40, 10, 3, '{"Leitura"}');
`;

const insertStageWithoutLineage = `
  insert into stages (id, career_id, revision_id, index, title, description) values
    ('s3', 'eixo-perfil', 'rev-2', 2, 'Etapa 3', 'Base');
`;

describe('catalog lineage migration', () => {
  it('backfills lineage_id with the row id and requires it afterwards', async () => {
    const empty = await createEmptyDatabase();
    try {
      const migration = migrationNamed('catalog_lineage');
      await migrateBefore(empty.url, migration);
      await runSql(empty.url, legacyCatalog);
      await applyMigration(empty.url, migration);
      expect(await select(empty.url, 'select id, lineage_id from stages order by id')).toEqual([
        { id: 's1', lineage_id: 's1' },
        { id: 's2', lineage_id: 's2' },
      ]);
      expect(await select(empty.url, 'select id, lineage_id from tasks order by id')).toEqual([
        { id: 't1', lineage_id: 't1' },
        { id: 't2', lineage_id: 't2' },
      ]);
      await expect(runSql(empty.url, insertStageWithoutLineage)).rejects.toThrow(/lineage_id/);
    } finally {
      await empty.drop();
    }
  });
});
