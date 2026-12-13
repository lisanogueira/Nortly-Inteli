import { catalogActor } from '../../../test/catalog-admin-setup';
import { draftKit } from '../../../test/catalog-draft-setup';
import { DiscardDraftUseCase } from './discard-draft.use-case';

async function setup() {
  const kit = await draftKit();
  const useCase = new DiscardDraftUseCase(
    kit.database,
    kit.clock,
    kit.drafts,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const run = (version = 1, key = 'discard-key-001', draftId = 'draft-1') =>
    useCase.execute({ draftId, version, idempotencyKey: key, actor: catalogActor });
  return { ...kit, run };
}

it('discards logically and audits', async () => {
  const { run, drafts, audits, clock } = await setup();
  await expect(run()).resolves.toEqual({ ok: true });
  expect(drafts.drafts[0]).toMatchObject({ discardedAt: clock.now(), version: 2 });
  expect(audits.events).toEqual([
    expect.objectContaining({ action: 'catalog.draft_discarded', targetId: 'draft-1' }),
  ]);
});

it('replays the same key and refuses a second discard with another key', async () => {
  const { run } = await setup();
  await run();
  await expect(run()).resolves.toEqual({ ok: true });
  await expect(run(2, 'discard-key-002')).rejects.toMatchObject({
    status: 409,
    code: 'draft_discarded',
  });
});

it('answers stale_version and 404', async () => {
  const { run } = await setup();
  await expect(run(5, 'discard-key-003')).rejects.toMatchObject({
    code: 'stale_version',
    details: { currentVersion: 1, status: 'open' },
  });
  await expect(run(1, 'discard-key-004', 'ghost')).rejects.toMatchObject({
    code: 'draft_not_found',
  });
});
