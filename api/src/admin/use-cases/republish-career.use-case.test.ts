import { catalogActor, catalogKit } from '../../../test/catalog-admin-setup';
import { RepublishCareerUseCase } from './republish-career.use-case';

function setup(published = false) {
  const kit = catalogKit();
  kit.addBackEndRevision();
  const career = kit.admin.careers[0];
  if (career) career.published = published;
  const useCase = new RepublishCareerUseCase(
    kit.database,
    kit.clock,
    kit.admin,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const run = (careerId = 'eixo-prova', key = 'republish-key-01') =>
    useCase.execute({ careerId, idempotencyKey: key, actor: catalogActor });
  return { ...kit, run };
}

it('makes the career available again and audits it', async () => {
  const { run, audits } = setup();
  await expect(run()).resolves.toMatchObject({ id: 'eixo-prova', published: true });
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'catalog.republished',
      targetId: 'eixo-prova',
      reason: null,
      before: { published: false },
    }),
  ]);
});

it('refuses an already published career and an unknown one', async () => {
  const { run } = setup(true);
  await expect(run()).rejects.toMatchObject({ status: 409, code: 'already_published' });
  await expect(run('ghost', 'republish-key-02')).rejects.toMatchObject({
    code: 'career_not_found',
  });
});

it('needs a current revision', async () => {
  const { run, admin } = setup();
  admin.careers.push({
    id: 'novo',
    name: 'Novo',
    published: false,
    position: 2,
    currentRevision: null,
    enrolledCount: 0,
    openDrafts: 1,
  });
  await expect(run('novo', 'republish-key-03')).rejects.toMatchObject({
    status: 409,
    code: 'no_current_revision',
  });
});
