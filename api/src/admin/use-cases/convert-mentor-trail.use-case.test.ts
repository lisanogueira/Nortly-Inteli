import { adminMentorshipKit } from '../../../test/admin-setup';
import { catalogActor } from '../../../test/catalog-admin-setup';
import { seedCareerDocument, seedRevisionSource } from '../../../test/catalog-document';
import { FakeCatalogAdminRepository } from '../../../test/fakes/catalog-admin-repository';
import { FakeCatalogRevisionRepository } from '../../../test/fakes/catalog-revision-repository';
import { FakeCatalogWriterRepository } from '../../../test/fakes/catalog-writer-repository';
import { testDecisionActor } from '../../../test/mentorship-setup';
import { CatalogDrafts } from '../../content/catalog-drafts';
import { CatalogLineage } from '../../content/catalog-lineage';
import { initialRevisionId } from '../../content/domain/initial-revision';
import { CatalogViews } from '../catalog-views';
import { ConvertMentorTrailUseCase } from './convert-mentor-trail.use-case';

async function setup(status: 'approved' | 'review' = 'approved') {
  const kit = adminMentorshipKit();
  await kit.addActor();
  const revisions = new FakeCatalogRevisionRepository();
  const id = initialRevisionId('eixo-prova');
  revisions.contents.set(id, {
    revisionId: id,
    careerId: 'eixo-prova',
    ...seedRevisionSource('eixo-prova'),
  });
  const drafts = new CatalogDrafts(
    kit.content,
    revisions,
    new FakeCatalogAdminRepository(),
    kit.catalogDraftRows,
  );
  await kit.trails.create(null, {
    id: 't1',
    mentorId: 'm1',
    name: 'Trilha',
    careerId: 'eixo-prova',
    steps: ['Fundamentos', 'Persistência'],
    submittedAt: kit.clock.now(),
  });
  if (status === 'approved') {
    await kit.database.transaction((tx) =>
      kit.trailDecisions.decideTrail(
        tx,
        {
          trailId: 't1',
          decision: 'approved',
          message: null,
          version: 1,
          actor: testDecisionActor,
        },
        kit.clock.now(),
      ),
    );
  }
  const views = new CatalogViews(
    kit.members,
    new CatalogLineage(new FakeCatalogWriterRepository(), revisions),
  );
  const useCase = new ConvertMentorTrailUseCase(
    kit.database,
    kit.clock,
    kit.trailDecisions,
    drafts,
    views,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const run = (version = 2, key = 'convert-key-01') =>
    useCase.execute({ trailId: 't1', body: { version }, idempotencyKey: key, actor: catalogActor });
  return { ...kit, run, id, views };
}

it('creates a draft on the current revision renaming only the stage titles', async () => {
  const { run, id, audits, catalogDraftRows } = await setup();
  const view = await run();
  const original = seedCareerDocument('eixo-prova');
  expect(view).toMatchObject({
    careerId: 'eixo-prova',
    basedOnRevisionId: id,
    sourceMentorTrailId: 't1',
    version: 1,
  });
  const content = view.content as typeof original;
  expect(content.stages[0]).toEqual({ ...original.stages[0], title: 'Fundamentos' });
  expect(content.stages[1]).toEqual({ ...original.stages[1], title: 'Persistência' });
  expect(content.stages.slice(2)).toEqual(original.stages.slice(2));
  expect(catalogDraftRows.drafts).toHaveLength(1);
  expect(audits.actions()).toContain('catalog.draft_created');
});

it('refuses a second conversion with the draft id', async () => {
  const { run } = await setup();
  const first = await run();
  await expect(run(2, 'convert-key-02')).rejects.toMatchObject({
    status: 409,
    code: 'already_converted',
    details: { draftId: first.id },
  });
});

it('refuses a proposal that is not approved and a stale version', async () => {
  const review = await setup('review');
  await expect(review.run(1)).rejects.toMatchObject({
    status: 409,
    code: 'trail_not_approved',
  });
  const approved = await setup();
  await expect(approved.run(1)).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'approved' },
  });
});

it('answers trail_not_found', async () => {
  const { database, clock, trailDecisions, catalogDrafts, views, auditTrail, idempotencyLedger } =
    await setup();
  const useCase = new ConvertMentorTrailUseCase(
    database,
    clock,
    trailDecisions,
    catalogDrafts,
    views,
    auditTrail,
    idempotencyLedger,
  );
  await expect(
    useCase.execute({
      trailId: 'ghost',
      body: { version: 1 },
      idempotencyKey: 'convert-key-09',
      actor: catalogActor,
    }),
  ).rejects.toMatchObject({ status: 404, code: 'trail_not_found' });
});
