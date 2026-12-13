import { catalogActor, catalogKit } from '../../../test/catalog-admin-setup';
import { seedCareerDocument } from '../../../test/catalog-document';
import type { CreateDraftBody } from '../dtos/admin-catalog.dto';
import { CreateDraftUseCase } from './create-draft.use-case';

async function setup() {
  const kit = catalogKit();
  await kit.addFounder();
  const revisionId = kit.addBackEndRevision();
  kit.revisions.contents.set('older', {
    revisionId: 'older',
    careerId: 'eixo-prova',
    ...(kit.revisions.contents.get(revisionId) ?? { summary: '', dayToDay: [], stages: [] }),
    summary: 'Resumo antigo',
  });
  const useCase = new CreateDraftUseCase(
    kit.database,
    kit.clock,
    kit.catalogDrafts,
    kit.views,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const run = (careerId: string, body: CreateDraftBody = {}, key = 'draft-key-0001') =>
    useCase.execute({ careerId, body, idempotencyKey: key, actor: catalogActor });
  return { ...kit, revisionId, run };
}

it('starts from the current revision when none is asked for', async () => {
  const { run, revisionId, audits } = await setup();
  const view = await run('eixo-prova');
  expect(view).toMatchObject({
    careerId: 'eixo-prova',
    basedOnRevisionId: revisionId,
    sourceMentorTrailId: null,
    version: 1,
    issues: [],
    updatedBy: { id: catalogActor.id, name: 'Fundadora' },
  });
  expect(view.content).toEqual(seedCareerDocument('eixo-prova'));
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'catalog.draft_created',
      after: { careerId: 'eixo-prova', basedOnRevisionId: revisionId },
    }),
  ]);
});

it('restores from an older revision', async () => {
  const { run } = await setup();
  const view = await run('eixo-prova', { fromRevisionId: 'older' });
  expect(view.basedOnRevisionId).toBe('older');
  expect((view.content as { summary: string }).summary).toBe('Resumo antigo');
});

it('answers 404 for an unknown career or revision', async () => {
  const { run } = await setup();
  await expect(run('ghost', {}, 'draft-key-0002')).rejects.toMatchObject({
    code: 'career_not_found',
  });
  await expect(
    run('eixo-prova', { fromRevisionId: 'ghost' }, 'draft-key-0003'),
  ).rejects.toMatchObject({ code: 'revision_not_found' });
});

it('replays the same key without a second draft', async () => {
  const { run, drafts } = await setup();
  const first = await run('eixo-prova');
  expect(await run('eixo-prova')).toEqual(first);
  expect(drafts.drafts).toHaveLength(1);
});
