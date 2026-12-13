import { trailKit } from '../../../test/trail-setup';
import { ListTrailCareersUseCase } from './list-trail-careers.use-case';

const at = new Date('2026-10-21T15:00:00Z');

async function setup() {
  const kit = trailKit();
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-prova', at));
  return { ...kit, useCase: new ListTrailCareersUseCase(kit.database, kit.trails, kit.content) };
}

it('lists the published careers marking the active one', async () => {
  const { attempts, useCase } = await setup();
  attempts.pass('u1', 'be-t1');
  attempts.pass('u1', 'be-t2');
  const { careers } = await useCase.execute('u1');
  expect(careers.map((career) => [career.id, career.active, career.completedStages])).toEqual([
    ['eixo-prova', true, 1],
    ['eixo-perfil', false, 0],
  ]);
});

it('rejects users without an enrollment', async () => {
  const kit = trailKit();
  const useCase = new ListTrailCareersUseCase(kit.database, kit.trails, kit.content);
  await expect(useCase.execute('u1')).rejects.toMatchObject({
    status: 409,
    code: 'onboarding_required',
  });
});
