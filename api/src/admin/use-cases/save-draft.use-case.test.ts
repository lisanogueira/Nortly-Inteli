import { catalogActor } from '../../../test/catalog-admin-setup';
import { seedCareerDocument } from '../../../test/catalog-document';
import { draftKit } from '../../../test/catalog-draft-setup';
import { SaveDraftUseCase } from './save-draft.use-case';

async function setup() {
  const kit = await draftKit({ summary: '', dayToDay: [], stages: [] });
  const useCase = new SaveDraftUseCase(
    kit.database,
    kit.clock,
    kit.drafts,
    kit.views,
    kit.auditTrail,
  );
  const run = (content = seedCareerDocument('eixo-prova'), version = 1, draftId = 'draft-1') =>
    useCase.execute({ draftId, content, version, actor: catalogActor });
  return { ...kit, run };
}

it('saves, bumps the version and recalculates the issues', async () => {
  const { run, drafts, audits } = await setup();
  const view = await run();
  expect(view).toMatchObject({ version: 2, issues: [] });
  expect(view.content).toEqual(seedCareerDocument('eixo-prova'));
  expect(drafts.drafts[0]?.version).toBe(2);
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'catalog.draft_saved',
      targetId: 'draft-1',
      before: { version: 1 },
      after: { version: 2 },
    }),
  ]);
});

it('saves incomplete content and lists the pending rules', async () => {
  const { run } = await setup();
  const document = seedCareerDocument('eixo-prova');
  const [stage] = document.stages;
  if (!stage) throw new Error('fixture');
  const view = await run({ ...document, summary: '', stages: [{ ...stage, tasks: [] }] });
  expect(view.version).toBe(2);
  expect(view.issues.map((issue) => `${issue.code}@${issue.path.join('.')}`).sort()).toEqual([
    'required@summary',
    'tasks_count@stages.0.tasks',
  ]);
});

it('answers stale_version with the current version', async () => {
  const { run } = await setup();
  await run();
  await expect(run(undefined, 1)).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'open' },
  });
});

it('answers 404 and draft_discarded', async () => {
  const { run, drafts, clock } = await setup();
  await expect(run(undefined, 1, 'ghost')).rejects.toMatchObject({ code: 'draft_not_found' });
  await drafts.close(null, {
    id: 'draft-1',
    expectedVersion: 1,
    by: catalogActor.id,
    at: clock.now(),
  });
  await expect(run(undefined, 2)).rejects.toMatchObject({
    status: 409,
    code: 'draft_discarded',
  });
});
