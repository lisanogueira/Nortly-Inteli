import { adminMentorshipKit } from '../../../test/admin-setup';
import { testDecisionActor } from '../../../test/mentorship-setup';
import type { MentorTrailDecisionBody } from '../dtos/admin-mentor-trail.dto';
import { DecideMentorTrailUseCase } from './decide-mentor-trail.use-case';

async function setup() {
  const kit = adminMentorshipKit();
  await kit.addActor();
  await kit.trails.create(null, {
    id: 't1',
    mentorId: 'm1',
    name: 'Trilha',
    careerId: 'eixo-perfil',
    steps: ['A'],
    submittedAt: kit.clock.now(),
  });
  const useCase = new DecideMentorTrailUseCase(
    kit.database,
    kit.clock,
    kit.trailDecisions,
    kit.trailDetails,
    kit.idempotencyLedger,
  );
  const run = (body: MentorTrailDecisionBody, idempotencyKey = 'key-00000001') =>
    useCase.execute({ trailId: 't1', body, idempotencyKey, actor: testDecisionActor });
  return { ...kit, run };
}

it('decides and answers the updated detail', async () => {
  const { run, notifications } = await setup();
  const detail = await run({
    decision: 'adjust',
    message: 'Detalhe melhor as etapas',
    version: 1,
  });
  expect(detail).toMatchObject({ status: 'adjust', version: 2 });
  expect(detail.decisions).toEqual([
    expect.objectContaining({
      decision: 'adjust',
      message: 'Detalhe melhor as etapas',
      actor: { id: testDecisionActor.id, name: 'Revisora' },
    }),
  ]);
  expect(detail.undo).not.toBeNull();
  expect(notifications.notifications.rows).toHaveLength(1);
});

it('replays the stored answer for the same key and payload', async () => {
  const { run, trailDecisionRows, audits } = await setup();
  const body = { decision: 'approved', version: 1 } as const;
  const first = await run(body);
  const second = await run(body);
  expect(second).toEqual(first);
  expect(trailDecisionRows.rows).toHaveLength(1);
  expect(audits.events).toHaveLength(1);
});

it('refuses the same key with another payload', async () => {
  const { run } = await setup();
  await run({ decision: 'approved', version: 1 });
  await expect(
    run({ decision: 'refused', message: 'Fora do escopo da carreira', version: 1 }),
  ).rejects.toMatchObject({ status: 409, code: 'idempotency_conflict' });
});

it('asks for a message on adjust and refused', async () => {
  const { run } = await setup();
  await expect(run({ decision: 'refused', version: 1 })).rejects.toMatchObject({
    status: 422,
    code: 'invalid_body',
  });
});

it('answers stale_version and not_in_review', async () => {
  const { run } = await setup();
  await expect(run({ decision: 'approved', version: 5 }, 'key-00000002')).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
  });
  await run({ decision: 'approved', version: 1 }, 'key-00000003');
  await expect(run({ decision: 'approved', version: 2 }, 'key-00000004')).rejects.toMatchObject({
    status: 409,
    code: 'not_in_review',
  });
});
