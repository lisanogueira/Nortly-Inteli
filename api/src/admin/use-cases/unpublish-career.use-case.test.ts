import { catalogActor, catalogKit } from '../../../test/catalog-admin-setup';
import { RepublishCareerUseCase } from './republish-career.use-case';
import { UnpublishCareerUseCase } from './unpublish-career.use-case';

function setup() {
  const kit = catalogKit();
  kit.addBackEndRevision();
  const unpublish = new UnpublishCareerUseCase(
    kit.database,
    kit.clock,
    kit.admin,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const republish = new RepublishCareerUseCase(
    kit.database,
    kit.clock,
    kit.admin,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const off = (careerId = 'eixo-prova', key = 'switch-key-001') =>
    unpublish.execute({
      careerId,
      body: { reason: 'Conteúdo em revisão' },
      idempotencyKey: key,
      actor: catalogActor,
    });
  const on = (careerId = 'eixo-prova', key = 'switch-key-002') =>
    republish.execute({ careerId, idempotencyKey: key, actor: catalogActor });
  return { ...kit, off, on };
}

it('unpublishes with the reason on the audit event and republishes without one', async () => {
  const { off, on, audits } = setup();
  await expect(off()).resolves.toMatchObject({ id: 'eixo-prova', published: false });
  await expect(on()).resolves.toMatchObject({ id: 'eixo-prova', published: true });
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'catalog.unpublished',
      reason: 'Conteúdo em revisão',
      before: { published: true },
      after: { published: false },
    }),
    expect.objectContaining({ action: 'catalog.republished', reason: null }),
  ]);
});

it('refuses repeated switches and unknown careers', async () => {
  const { off, on } = setup();
  await expect(on('eixo-prova', 'switch-key-003')).rejects.toMatchObject({
    status: 409,
    code: 'already_published',
  });
  await off();
  await expect(off('eixo-prova', 'switch-key-004')).rejects.toMatchObject({
    status: 409,
    code: 'already_unpublished',
  });
  await expect(off('ghost', 'switch-key-005')).rejects.toMatchObject({
    code: 'career_not_found',
  });
  await expect(on('ghost', 'switch-key-006')).rejects.toMatchObject({
    code: 'career_not_found',
  });
});

it('needs a current revision to republish', async () => {
  const { on, admin } = setup();
  admin.careers.push({
    id: 'novo',
    name: 'Novo',
    published: false,
    position: 2,
    currentRevision: null,
    enrolledCount: 0,
    openDrafts: 1,
  });
  await expect(on('novo', 'switch-key-007')).rejects.toMatchObject({
    status: 409,
    code: 'no_current_revision',
  });
});

it('replays the stored answer for the same key', async () => {
  const { off, audits } = setup();
  const first = await off();
  expect(await off()).toEqual(first);
  expect(audits.events).toHaveLength(1);
});
