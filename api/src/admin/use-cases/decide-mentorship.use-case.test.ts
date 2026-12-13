import { adminMentorshipKit } from '../../../test/admin-setup';
import { fullChecklist, testDecisionActor } from '../../../test/mentorship-setup';
import type { MentorshipDecisionBody } from '../dtos/admin-mentorship.dto';
import { DecideMentorshipUseCase } from './decide-mentorship.use-case';

async function setup() {
  const kit = adminMentorshipKit();
  await kit.submit('u1');
  const useCase = new DecideMentorshipUseCase(
    kit.database,
    kit.clock,
    kit.decisions,
    kit.details,
    kit.idempotencyLedger,
  );
  return { ...kit, useCase };
}

const approval: MentorshipDecisionBody = {
  decision: 'verified',
  checklist: { ...fullChecklist, linkedinMatches: true, roleConfirmed: true },
  version: 1,
};

function command(body: MentorshipDecisionBody, idempotencyKey = 'key-00000001') {
  return { userId: 'u1', body, idempotencyKey, actor: testDecisionActor };
}

it('decides with the checklist and answers the detail with the new version and undo', async () => {
  const { useCase, clock, decisionRows, notifications, audits } = await setup();
  const detail = await useCase.execute(command(approval));
  expect(detail).toMatchObject({ userId: 'u1', status: 'verified', version: 2 });
  expect(detail.undo).toEqual({
    decisionId: decisionRows.rows[0]?.id,
    until: new Date(clock.now().getTime() + 10 * 60_000).toISOString(),
  });
  expect(decisionRows.rows[0]).toMatchObject({ checklist: fullChecklist, reason: null });
  expect(audits.actions()).toEqual(['mentorship.decided']);
  expect(notifications.sender.sent).toEqual([expect.objectContaining({ kind: 'mentorship' })]);
});

it('keeps the reason and the optional checklist of a refusal', async () => {
  const { useCase, decisionRows } = await setup();
  const detail = await useCase.execute(
    command({ decision: 'refused', reason: 'Perfil sem experiência na área', version: 1 }),
  );
  expect(detail.status).toBe('refused');
  expect(detail.retryAvailableAt).not.toBeNull();
  expect(decisionRows.rows[0]).toMatchObject({
    reason: 'Perfil sem experiência na área',
    checklist: null,
  });
});

it('replays the same key and body without deciding or pushing again', async () => {
  const { useCase, decisionRows, notifications, idempotency } = await setup();
  const first = await useCase.execute(command(approval));
  const again = await useCase.execute(command(approval));
  expect(again).toEqual(first);
  expect(decisionRows.rows).toHaveLength(1);
  expect(notifications.sender.sent).toHaveLength(1);
  expect(idempotency.records[0]).toMatchObject({
    memberId: testDecisionActor.id,
    scope: 'POST /admin/mentorships/u1/decision',
  });
});

it('refuses the same key with another body', async () => {
  const { useCase } = await setup();
  await useCase.execute(command(approval));
  await expect(
    useCase.execute(command({ decision: 'refused', reason: 'Outro motivo qualquer', version: 1 })),
  ).rejects.toMatchObject({ status: 409, code: 'idempotency_conflict' });
});

it('answers stale_version without pushing anything', async () => {
  const { useCase, notifications } = await setup();
  await expect(
    useCase.execute(command({ ...approval, version: 7 }, 'key-00000002')),
  ).rejects.toMatchObject({ status: 409, code: 'stale_version' });
  expect(notifications.sender.sent).toHaveLength(0);
});
