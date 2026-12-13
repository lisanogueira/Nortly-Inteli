import { catalogActor, catalogKit } from '../../../test/catalog-admin-setup';
import { CreateCareerUseCase } from './create-career.use-case';

function setup() {
  const kit = catalogKit();
  kit.addBackEndRevision();
  const useCase = new CreateCareerUseCase(
    kit.database,
    kit.clock,
    kit.catalogDrafts,
    kit.admin,
    kit.auditTrail,
    kit.idempotencyLedger,
  );
  const run = (name: string, idempotencyKey = 'create-key-001') =>
    useCase.execute({ body: { name }, idempotencyKey, actor: catalogActor });
  return { ...kit, run };
}

it('creates an unpublished career at the next position with an empty draft', async () => {
  const { run, drafts, audits, admin } = setup();
  const item = await run('Ciência de Dados');
  expect(item).toMatchObject({
    id: 'ciencia-de-dados',
    name: 'Ciência de Dados',
    published: false,
    position: 2,
    currentRevision: null,
    enrolledCount: 0,
  });
  expect(admin.careers.map((career) => career.id)).toEqual(['eixo-prova', 'ciencia-de-dados']);
  expect(drafts.drafts).toEqual([
    expect.objectContaining({
      careerId: 'ciencia-de-dados',
      basedOnRevisionId: null,
      sourceMentorTrailId: null,
      version: 1,
      content: { summary: '', dayToDay: [], stages: [] },
      createdBy: catalogActor.id,
    }),
  ]);
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'catalog.career_created',
      targetType: 'career',
      targetId: 'ciencia-de-dados',
      actorRole: 'founder',
    }),
  ]);
});

it('replays the stored answer for the same key', async () => {
  const { run, drafts } = setup();
  const first = await run('Segurança');
  const second = await run('Segurança');
  expect(second).toEqual(first);
  expect(drafts.drafts).toHaveLength(1);
});

it('refuses an existing career and a name without usable characters', async () => {
  const { run } = setup();
  await expect(run('Eixo Prova', 'create-key-002')).rejects.toMatchObject({
    status: 409,
    code: 'career_exists',
  });
  await expect(run('***', 'create-key-003')).rejects.toMatchObject({
    status: 422,
    code: 'invalid_career_name',
  });
});
