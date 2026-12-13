import { moderationKit, reportOf } from '../../test/moderation-setup';

const decidedAt = new Date('2026-10-26T16:00:00Z');

function input(caseId: string, version: number) {
  return {
    caseId,
    version,
    action: 'remove',
    resolution: 'removed' as const,
    reason: 'Conteúdo ofensivo',
    actorId: 'staff-1',
    sanctionId: null,
  };
}

async function setup() {
  const kit = moderationKit();
  const record = await kit.database.transaction((tx) =>
    kit.moderation.open(tx, reportOf(), new Date('2026-10-26T15:00:00Z')),
  );
  return { kit, record };
}

it('resolves the case, bumps the version and stores the decision', async () => {
  const { kit, record } = await setup();
  const outcome = await kit.database.transaction((tx) =>
    kit.decisions.decide(tx, input(record.id, 1), decidedAt),
  );
  expect(outcome.record).toMatchObject({
    status: 'resolved',
    resolution: 'removed',
    version: 2,
    resolvedAt: decidedAt,
  });
  expect(outcome.decision).toMatchObject({ resultingVersion: 2, compensatesId: null });
  expect(kit.repository.decisions).toHaveLength(1);
});

it('rejects a stale version with the current one', async () => {
  const { kit, record } = await setup();
  await expect(
    kit.database.transaction((tx) => kit.decisions.decide(tx, input(record.id, 5), decidedAt)),
  ).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1, status: 'open' },
  });
});

it('rejects a second decision on a resolved case', async () => {
  const { kit, record } = await setup();
  await kit.database.transaction((tx) => kit.decisions.decide(tx, input(record.id, 1), decidedAt));
  await expect(
    kit.database.transaction((tx) => kit.decisions.decide(tx, input(record.id, 2), decidedAt)),
  ).rejects.toMatchObject({ status: 409, code: 'case_resolved' });
});

it('rejects an unknown case', async () => {
  const { kit } = await setup();
  await expect(
    kit.database.transaction((tx) => kit.decisions.decide(tx, input('nope', 1), decidedAt)),
  ).rejects.toMatchObject({ status: 404, code: 'case_not_found' });
});

describe('undo', () => {
  async function decided() {
    const { kit, record } = await setup();
    const { decision } = await kit.database.transaction((tx) =>
      kit.decisions.decide(tx, input(record.id, 1), decidedAt),
    );
    const undo = (version = 2, at = new Date('2026-10-26T16:05:00Z'), decisionId = decision.id) =>
      kit.database.transaction((tx) =>
        kit.decisions.undo(tx, { caseId: record.id, decisionId, version, actorId: 'staff-2' }, at),
      );
    return { kit, record, decision, undo };
  }

  it('reopens the case with a compensation linked to the decision', async () => {
    const { kit, decision, undo } = await decided();
    const outcome = await undo();
    expect(outcome.record).toMatchObject({
      status: 'open',
      resolution: null,
      resolvedAt: null,
      version: 3,
    });
    expect(outcome.decision).toMatchObject({
      action: 'undo',
      compensatesId: decision.id,
      resultingVersion: 3,
      actorId: 'staff-2',
    });
    expect(outcome.original.id).toBe(decision.id);
    expect(kit.repository.decisions).toHaveLength(2);
  });

  it('expires after ten minutes', async () => {
    const { undo } = await decided();
    await expect(undo(2, new Date('2026-10-26T16:10:01Z'))).rejects.toMatchObject({
      status: 409,
      code: 'undo_expired',
    });
  });

  it('is not applicable twice or after the case changed', async () => {
    const { undo, decision } = await decided();
    const outcome = await undo();
    await expect(undo(3)).rejects.toMatchObject({ status: 409, code: 'undo_not_applicable' });
    await expect(undo(3, undefined, outcome.decision.id)).rejects.toMatchObject({
      code: 'undo_not_applicable',
    });
    expect(decision.id).toBeDefined();
  });

  it('is not applicable when another open case exists for the target', async () => {
    const { kit, undo } = await decided();
    await kit.database.transaction((tx) =>
      kit.moderation.open(tx, reportOf(), new Date('2026-10-26T16:01:00Z')),
    );
    await expect(undo()).rejects.toMatchObject({ status: 409, code: 'undo_not_applicable' });
  });

  it('rejects a stale version and an unknown decision', async () => {
    const { undo } = await decided();
    await expect(undo(9)).rejects.toMatchObject({ status: 409, code: 'stale_version' });
    await expect(undo(2, undefined, 'ghost')).rejects.toMatchObject({
      status: 404,
      code: 'decision_not_found',
    });
  });
});
