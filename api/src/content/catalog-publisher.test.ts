import { seedCareerDocument, seedRevisionSource } from '../../test/catalog-document';
import { FakeCatalogDraftRepository } from '../../test/fakes/catalog-draft-repository';
import { FakeCatalogRevisionRepository } from '../../test/fakes/catalog-revision-repository';
import { FakeCatalogWriterRepository } from '../../test/fakes/catalog-writer-repository';
import { fakeDatabase } from '../../test/fakes/database';
import { CatalogLineage } from './catalog-lineage';
import { CatalogPublisher } from './catalog-publisher';
import type { CareerDraftDocument } from './domain/career-document';

const at = new Date('2026-10-26T15:00:00Z');

async function setup(document: CareerDraftDocument = seedCareerDocument('eixo-prova')) {
  const writer = new FakeCatalogWriterRepository();
  writer.users.add('mentor-1');
  const drafts = new FakeCatalogDraftRepository();
  const draft = await drafts.insert(null, {
    id: 'draft-1',
    careerId: 'eixo-prova',
    basedOnRevisionId: null,
    sourceMentorTrailId: 'trail-1',
    content: document,
    createdBy: 'staff-1',
    at,
  });
  const revisions = new FakeCatalogRevisionRepository();
  const publisher = new CatalogPublisher(writer, drafts, new CatalogLineage(writer, revisions));
  const publish = () =>
    fakeDatabase().transaction((tx) =>
      publisher.publish(tx, { draft, document, actorId: 'staff-1', at }),
    );
  function withBase(): void {
    writer.current.set('eixo-prova', { id: 'revision-old', number: 3 });
    const source = seedRevisionSource('eixo-prova');
    revisions.contents.set('revision-old', {
      revisionId: 'revision-old',
      careerId: 'eixo-prova',
      ...source,
    });
  }
  return { writer, drafts, draft, revisions, withBase, publish };
}

it('writes revision 1 and its content in order and closes the draft', async () => {
  const { writer, drafts, publish } = await setup();
  const outcome = await publish();
  expect(outcome.previous).toBeNull();
  expect(outcome.revision).toMatchObject({
    careerId: 'eixo-prova',
    number: 1,
    totalStages: 6,
    basedOnRevisionId: null,
    sourceMentorTrailId: 'trail-1',
    publishedBy: 'staff-1',
    publishedAt: at,
  });
  expect(writer.calls).toEqual(['lockCareer', 'insertRevision', 'insertContent', 'makeCurrent']);
  expect(writer.contents[0]?.stages).toHaveLength(6);
  expect(drafts.drafts[0]?.discardedAt).toEqual(at);
});

it('numbers the next revision and keeps the previous one as the base', async () => {
  const { publish, withBase } = await setup();
  withBase();
  const outcome = await publish();
  expect(outcome.previous).toEqual({ id: 'revision-old', number: 3 });
  expect(outcome.revision).toMatchObject({ number: 4, basedOnRevisionId: 'revision-old' });
});

it('refuses a draft with pending issues before writing anything', async () => {
  const { writer, publish } = await setup({ summary: '', dayToDay: [], stages: [] });
  await expect(publish()).rejects.toMatchObject({
    status: 422,
    code: 'draft_not_publishable',
    details: {
      issues: expect.arrayContaining([
        expect.objectContaining({ code: 'stages_count' }),
      ]) as unknown,
    },
  });
  expect(writer.calls).toEqual(['lockCareer']);
});

it('refuses a mentor that does not exist and points at the field', async () => {
  const { writer, publish } = await setup();
  writer.users.clear();
  await expect(publish()).rejects.toMatchObject({
    code: 'draft_not_publishable',
    details: {
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: 'mentor_not_found',
          path: ['stages', 0, 'tasks', 1, 'mentorId'],
        }),
      ]) as unknown,
    },
  });
  expect(writer.calls).toEqual(['lockCareer']);
});

it('refuses a draft without originId when the career has revisions', async () => {
  const document = seedCareerDocument('eixo-prova');
  const [stage] = document.stages;
  if (!stage) throw new Error('seed without stage');
  delete stage.originId;
  const { writer, publish, withBase } = await setup(document);
  withBase();
  await expect(publish()).rejects.toMatchObject({
    status: 422,
    code: 'draft_not_publishable',
    details: {
      issues: expect.arrayContaining([
        expect.objectContaining({ code: 'origin_required', path: ['stages', 0, 'originId'] }),
      ]) as unknown,
    },
  });
  expect(writer.calls).toEqual(['lockCareer']);
});

it('materializes with the lineage of the base revision', async () => {
  const { writer, revisions, withBase, publish } = await setup();
  withBase();
  const source = seedRevisionSource('eixo-prova');
  revisions.lineages.set('revision-old', {
    stages: new Map(source.stages.map((stage) => [stage.id, `L-${stage.id}`])),
    tasks: new Map(
      source.stages.flatMap((stage) => stage.tasks.map((task) => [task.id, `L-${task.id}`])),
    ),
  });
  await publish();
  const content = writer.contents[0];
  expect(content?.stages[0]?.lineageId).toBe(`L-${source.stages[0]?.id}`);
  expect(content?.tasks[0]?.lineageId).toBe(`L-${source.stages[0]?.tasks[0]?.id}`);
  expect(content?.tasks[0]?.id).not.toBe(content?.tasks[0]?.lineageId);
});

it('locks the career before reading the base', async () => {
  const { writer, revisions, withBase, publish } = await setup();
  withBase();
  revisions.onLineageOf = () => writer.calls.push('lineageOf');
  await publish();
  expect(writer.calls.slice(0, 2)).toEqual(['lockCareer', 'lineageOf']);
});

it('carries the recommendation state from the previous revision after writing content', async () => {
  const { writer, withBase, publish } = await setup();
  withBase();
  const outcome = await publish();
  expect(writer.carried).toEqual([
    { fromRevisionId: 'revision-old', toRevisionId: outcome.revision.id },
  ]);
  expect(writer.calls).toEqual([
    'lockCareer',
    'insertRevision',
    'insertContent',
    'carryRecommendationState',
    'makeCurrent',
  ]);
});

it('does not carry anything for the first revision', async () => {
  const { writer, publish } = await setup();
  await publish();
  expect(writer.carried).toEqual([]);
});

it('lets a failure while writing content reach the caller', async () => {
  const { writer, publish } = await setup();
  writer.failOnInsertContent = true;
  await expect(publish()).rejects.toThrow('forced failure');
  expect(writer.calls).not.toContain('makeCurrent');
});
