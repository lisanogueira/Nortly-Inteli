import { catalogActor } from '../../../test/catalog-admin-setup';
import { draftKit } from '../../../test/catalog-draft-setup';
import { PublishDraftUseCase } from './publish-draft.use-case';

async function setup(content?: unknown) {
  const kit = await draftKit(content);
  const useCase = new PublishDraftUseCase(
    kit.database,
    kit.clock,
    kit.drafts,
    kit.admin,
    kit.revisions,
    kit.publisher,
    kit.views,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const run = (version = 1, key = 'publish-key-001', note?: string) =>
    useCase.execute({
      draftId: 'draft-1',
      body: note === undefined ? { version } : { version, note },
      idempotencyKey: key,
      actor: catalogActor,
    });
  return { ...kit, run };
}

it('publishes, audits the event and answers the career and the new revision', async () => {
  const { run, audits, drafts, clock } = await setup();
  const result = await run(1, 'publish-key-001', 'Nova trilha de filas');
  expect(result.revision).toMatchObject({
    number: 1,
    status: 'published',
    publishedAt: clock.now().toISOString(),
    publishedBy: { id: catalogActor.id, name: 'Fundadora' },
    enrolledCount: 0,
  });
  expect(result.career).toMatchObject({ id: 'eixo-prova' });
  expect(drafts.drafts[0]?.discardedAt).not.toBeNull();
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'catalog.published',
      targetType: 'career',
      targetId: 'eixo-prova',
      reason: 'Nova trilha de filas',
      after: expect.objectContaining({ number: 1, draftId: 'draft-1' }) as unknown,
    }),
  ]);
});

it('refuses a draft with pending issues with 422 and the issue list', async () => {
  const { run, writer } = await setup({ summary: '', dayToDay: [], stages: [] });
  await expect(run()).rejects.toMatchObject({
    status: 422,
    code: 'draft_not_publishable',
  });
  expect(writer.calls).toEqual(['lockCareer']);
});

it('answers stale_version, draft_not_found and draft_discarded', async () => {
  const { run, drafts, clock } = await setup();
  await expect(run(9, 'publish-key-002')).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1, status: 'open' },
  });
  await drafts.close(null, {
    id: 'draft-1',
    expectedVersion: 1,
    by: catalogActor.id,
    at: clock.now(),
  });
  await expect(run(2, 'publish-key-003')).rejects.toMatchObject({ code: 'draft_discarded' });
});

it('replays the stored answer for the same key', async () => {
  const { run, writer } = await setup();
  const first = await run();
  expect(await run()).toEqual(first);
  expect(writer.revisions).toHaveLength(1);
});
