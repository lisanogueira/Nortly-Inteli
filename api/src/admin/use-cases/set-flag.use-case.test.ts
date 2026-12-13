import { adminSettingsKit, founderActor } from '../../../test/admin-settings-setup';
import { SetFlagUseCase } from './set-flag.use-case';

const reason = 'Custo da IA acima do previsto';

function setup() {
  const kit = adminSettingsKit();
  const useCase = new SetFlagUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.flags,
  );
  const run = (
    key: 'resume_analysis' | 'interview' | 'room_creation',
    body: { enabled: boolean; reason: string; version: number },
    idempotencyKey = 'key-00000001',
  ) => useCase.execute({ key, body, idempotencyKey, actor: founderActor });
  return { ...kit, run };
}

it('turns a flag off, bumps its version and answers the view', async () => {
  const { run, flagRepository } = setup();
  const view = await run('interview', { enabled: false, reason, version: 1 });
  expect(view).toMatchObject({ key: 'interview', enabled: false, version: 2 });
  expect(flagRepository.flags.get('interview')).toMatchObject({
    enabled: false,
    updatedBy: founderActor.id,
  });
});

it('records settings.flag_changed with the reason and the versions', async () => {
  const { run, audits, clock } = setup();
  await run('room_creation', { enabled: false, reason, version: 1 });
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'settings.flag_changed',
      targetType: 'flag',
      targetId: 'room_creation',
      actorId: founderActor.id,
      actorRole: 'founder',
      reason,
      before: { enabled: true, version: 1 },
      after: { enabled: false, version: 2 },
      requestId: founderActor.requestId,
      at: clock.now(),
    }),
  ]);
});

it('rejects a stale version with the current one and records nothing', async () => {
  const { run, audits } = setup();
  await run('interview', { enabled: false, reason, version: 1 });
  await expect(
    run('interview', { enabled: true, reason, version: 1 }, 'key-00000002'),
  ).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'disabled' },
  });
  expect(audits.events).toHaveLength(1);
});

it('replays the stored response for the same idempotency key and payload', async () => {
  const { run, audits } = setup();
  const body = { enabled: false, reason, version: 1 };
  const first = await run('interview', body);
  await expect(run('interview', body)).resolves.toEqual(first);
  expect(audits.events).toHaveLength(1);
});

it('answers idempotency_conflict for the same key with another payload', async () => {
  const { run } = setup();
  await run('interview', { enabled: false, reason, version: 1 });
  await expect(run('interview', { enabled: true, reason, version: 1 })).rejects.toMatchObject({
    status: 409,
    code: 'idempotency_conflict',
  });
});
