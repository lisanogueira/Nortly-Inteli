import { FakeCatalogRevisionRepository } from '../../test/fakes/catalog-revision-repository';
import { FakeCatalogWriterRepository } from '../../test/fakes/catalog-writer-repository';
import { idleTx } from '../../test/fakes/database';
import { CatalogLineage } from './catalog-lineage';
import type { CareerDraftDocument } from './domain/career-document';
import { noOrigins } from './domain/origin-lineage';

function setup() {
  const writer = new FakeCatalogWriterRepository();
  const revisions = new FakeCatalogRevisionRepository();
  revisions.lineages.set('rev-1', {
    stages: new Map([['s1', 'L-s1']]),
    tasks: new Map([['t1', 'L-t1']]),
  });
  revisions.lineages.set('rev-2', {
    stages: new Map([['s2', 'L-s2']]),
    tasks: new Map(),
  });
  const lineage = new CatalogLineage(writer, revisions);
  return { writer, lineage, tx: idleTx };
}

const document: CareerDraftDocument = {
  summary: '',
  dayToDay: [],
  stages: [
    {
      title: 'Etapa',
      description: 'Descrição',
      tasks: [],
      materials: [],
      certifications: [],
      recommendation: null,
    },
  ],
};

it('answers null when the career has no revision', async () => {
  const { lineage, tx } = setup();
  expect(await lineage.originsFor(tx, 'eixo-prova', null)).toBeNull();
});

it('uses the base of the draft when it has one', async () => {
  const { writer, lineage, tx } = setup();
  writer.current.set('eixo-prova', { id: 'rev-2', number: 2 });
  const origins = await lineage.originsFor(tx, 'eixo-prova', 'rev-1');
  expect(origins?.stages.get('s1')).toBe('L-s1');
});

it('falls back to the current revision when the draft has no base', async () => {
  const { writer, lineage, tx } = setup();
  writer.current.set('eixo-prova', { id: 'rev-2', number: 2 });
  const origins = await lineage.originsFor(tx, 'eixo-prova', null);
  expect(origins?.stages.get('s2')).toBe('L-s2');
});

it('answers no origins when there is a revision but no base to read', async () => {
  const { writer, lineage, tx } = setup();
  writer.revisions.push({
    id: 'rev-x',
    careerId: 'eixo-prova',
    number: 1,
    summary: '',
    dayToDay: [],
    totalStages: 0,
    basedOnRevisionId: null,
    sourceMentorTrailId: null,
    publishedBy: 'staff-1',
    publishedAt: new Date(),
  });
  expect(await lineage.originsFor(tx, 'eixo-prova', null)).toEqual(noOrigins);
});

it('reports origin issues against the resolved base', async () => {
  const { writer, lineage, tx } = setup();
  writer.current.set('eixo-prova', { id: 'rev-1', number: 1 });
  const issues = await lineage.issues(
    tx,
    { careerId: 'eixo-prova', basedOnRevisionId: null },
    document,
  );
  expect(issues.map((issue) => issue.code)).toEqual(['origin_required']);
});
