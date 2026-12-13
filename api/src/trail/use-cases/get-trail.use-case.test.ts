import { trailKit } from '../../../test/trail-setup';
import { GetTrailUseCase } from './get-trail.use-case';

const at = new Date('2026-10-21T15:00:00Z');

async function setup(careerId = 'eixo-prova') {
  const kit = trailKit();
  if (careerId === 'simulado-adaptativo') kit.enrollments.enrollments.set('u1', careerId);
  else await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', careerId, at));
  return { ...kit, useCase: new GetTrailUseCase(kit.database, kit.trails) };
}

it('starts a fresh trail on the first task', async () => {
  const { useCase } = await setup();
  const trail = await useCase.execute('u1');
  expect(trail).toMatchObject({
    career: { id: 'eixo-prova', name: 'Back-end' },
    stage: { id: 'be-s1', index: 1, total: 2, tasksDone: 0, tasksTotal: 2 },
    nextStage: { index: 2, bonusXp: 50 },
  });
  expect(trail.tasks.map((task) => task.status)).toEqual(['current', 'locked']);
  expect(trail.tasks[0]).toMatchObject({ id: 'be-t1', xp: 30, failedLastAttempt: false });
});

it('shows the second stage once the first is passed', async () => {
  const { attempts, useCase } = await setup();
  attempts.pass('u1', 'be-t1');
  attempts.pass('u1', 'be-t2');
  const trail = await useCase.execute('u1');
  expect(trail.stage).toMatchObject({ id: 'be-s2', index: 2, tasksDone: 0 });
  expect(trail.nextStage).toBeNull();
  expect(trail.tasks.map((task) => task.status)).toEqual(['current', 'locked']);
});

it('reports a failed last attempt on the current task', async () => {
  const { attempts, useCase } = await setup();
  attempts.pass('u1', 'be-t1', 1);
  const trail = await useCase.execute('u1');
  expect(trail.tasks[0]).toMatchObject({ status: 'current', failedLastAttempt: true });
});

it('returns an empty trail for a career without published stages', async () => {
  const { useCase } = await setup('simulado-adaptativo');
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    stage: null,
    nextStage: null,
    tasks: [],
  });
});

it('requires onboarding', async () => {
  const kit = trailKit();
  const useCase = new GetTrailUseCase(kit.database, kit.trails);
  await expect(useCase.execute('u1')).rejects.toMatchObject({ code: 'onboarding_required' });
});
