import { adminSettingsKit, founderActor } from '../../../test/admin-settings-setup';
import { idleTx } from '../../../test/fakes/database';
import { UpdatePartnerUseCase } from './update-partner.use-case';

async function setup() {
  const kit = adminSettingsKit();
  const partner = await kit.partners.create(
    idleTx,
    { name: 'Alura', url: 'https://alura.com.br' },
    kit.clock.now(),
  );
  const useCase = new UpdatePartnerUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.partners,
  );
  const run = (
    body: { name?: string; url?: string; active?: boolean; version: number },
    key = 'key-00000001',
    partnerId = partner.id,
  ) => useCase.execute({ partnerId, body, idempotencyKey: key, actor: founderActor });
  return { ...kit, partner, run };
}

it('pauses the partner and keeps the other fields', async () => {
  const { run } = await setup();
  await expect(run({ active: false, version: 1 })).resolves.toMatchObject({
    name: 'Alura',
    active: false,
    version: 2,
  });
});

it('renames and changes the url', async () => {
  const { run } = await setup();
  await expect(
    run({ name: 'Alura Cursos', url: 'https://cursos.alura.com.br', version: 1 }),
  ).resolves.toMatchObject({ name: 'Alura Cursos', url: 'https://cursos.alura.com.br' });
});

it('records settings.partner_updated with before and after', async () => {
  const { run, audits, partner } = await setup();
  await run({ active: false, version: 1 });
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'settings.partner_updated',
      targetId: partner.id,
      before: { name: 'Alura', url: 'https://alura.com.br', active: true, version: 1 },
      after: { name: 'Alura', url: 'https://alura.com.br', active: false, version: 2 },
    }),
  ]);
});

it('answers stale_version with the current status', async () => {
  const { run } = await setup();
  await run({ active: false, version: 1 });
  await expect(run({ name: 'Nova', version: 1 }, 'key-00000002')).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'paused' },
  });
});

it('answers 404 partner_not_found', async () => {
  const { run } = await setup();
  await expect(run({ active: false, version: 1 }, 'key-00000003', 'missing')).rejects.toMatchObject(
    {
      status: 404,
      code: 'partner_not_found',
    },
  );
});
