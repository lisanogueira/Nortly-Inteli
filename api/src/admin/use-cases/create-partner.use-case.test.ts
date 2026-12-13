import { adminSettingsKit, founderActor } from '../../../test/admin-settings-setup';
import { CreatePartnerUseCase } from './create-partner.use-case';

function setup() {
  const kit = adminSettingsKit();
  const useCase = new CreatePartnerUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.partners,
  );
  const run = (body = { name: 'Alura', url: 'https://alura.com.br' }, key = 'key-00000001') =>
    useCase.execute({ body, idempotencyKey: key, actor: founderActor });
  return { ...kit, run };
}

it('creates an active partner at version one with no materials', async () => {
  const { run } = setup();
  await expect(run()).resolves.toMatchObject({
    name: 'Alura',
    url: 'https://alura.com.br',
    active: true,
    materials: 0,
    version: 1,
  });
});

it('records settings.partner_created', async () => {
  const { run, audits, clock } = setup();
  const partner = await run();
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'settings.partner_created',
      targetType: 'partner',
      targetId: partner.id,
      actorId: founderActor.id,
      before: null,
      after: { name: 'Alura', url: 'https://alura.com.br', active: true, version: 1 },
      at: clock.now(),
    }),
  ]);
});

it('replays the same key without creating a second partner', async () => {
  const { run, partnerRepository } = setup();
  const first = await run();
  await expect(run()).resolves.toEqual(first);
  expect(partnerRepository.rows).toHaveLength(1);
});

it('answers idempotency_conflict for the same key with another payload', async () => {
  const { run } = setup();
  await run();
  await expect(run({ name: 'Outra', url: 'https://outra.dev' })).rejects.toMatchObject({
    status: 409,
    code: 'idempotency_conflict',
  });
});
