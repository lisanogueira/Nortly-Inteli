import { adminMentorshipKit } from '../../../test/admin-setup';
import { testDecisionActor } from '../../../test/mentorship-setup';
import { UndoMentorshipDecisionUseCase } from './undo-mentorship-decision.use-case';

async function setup() {
  const kit = adminMentorshipKit();
  await kit.submit('u1');
  const decisionId = await kit.decide('u1', 'verified');
  const useCase = new UndoMentorshipDecisionUseCase(
    kit.database,
    kit.clock,
    kit.decisions,
    kit.details,
    kit.idempotencyLedger,
  );
  return { ...kit, decisionId, useCase };
}

function command(decisionId: string, version = 2, idempotencyKey = 'undo-key-0001') {
  return { userId: 'u1', body: { decisionId, version }, idempotencyKey, actor: testDecisionActor };
}

it('brings the request back to pending within ten minutes and notifies again', async () => {
  const { useCase, clock, decisionId, decisionRows, audits, notifications, idempotency } =
    await setup();
  clock.advance(10 * 60_000);
  const detail = await useCase.execute(command(decisionId));
  expect(detail).toMatchObject({ status: 'pending', version: 3, undo: null, decidedAt: null });
  expect(detail.decisions[0]).toMatchObject({ decision: 'undo' });
  expect(decisionRows.rows[1]).toMatchObject({ decision: 'undo', compensatesId: decisionId });
  expect(audits.actions()).toEqual(['mentorship.decided', 'mentorship.decision_undone']);
  expect(notifications.sender.sent).toHaveLength(1);
  expect(idempotency.records[0]?.scope).toBe('POST /admin/mentorships/u1/decision/undo');
});

it('replays the same key without undoing or pushing twice', async () => {
  const { useCase, decisionId, decisionRows, notifications } = await setup();
  const first = await useCase.execute(command(decisionId));
  expect(await useCase.execute(command(decisionId))).toEqual(first);
  expect(decisionRows.rows).toHaveLength(2);
  expect(notifications.sender.sent).toHaveLength(1);
});

it('answers undo_expired after the window', async () => {
  const { useCase, clock, decisionId, notifications } = await setup();
  clock.advance(10 * 60_000 + 1);
  await expect(useCase.execute(command(decisionId))).rejects.toMatchObject({
    status: 409,
    code: 'undo_expired',
  });
  expect(notifications.sender.sent).toHaveLength(0);
});
