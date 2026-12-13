import { trailKit } from '../../../test/trail-setup';
import { GetTaskUseCase } from './get-task.use-case';

async function setup() {
  const kit = trailKit();
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  return { ...kit, useCase: new GetTaskUseCase(kit.database, kit.trails, kit.content) };
}

it('opens the current task without the answer key', async () => {
  const { useCase } = await setup();
  const task = await useCase.execute('u1', 'be-t1');
  expect(task).toMatchObject({
    id: 'be-t1',
    position: 1,
    careerName: 'Back-end',
    status: 'current',
    passingScore: 2,
    mentorName: null,
    xp: 30,
  });
  expect(task.questions).toHaveLength(3);
  expect(JSON.stringify(task)).not.toMatch(/correctOptionId|explanation/);
});

it('names the mentor of a mentored task', async () => {
  const { attempts, useCase } = await setup();
  attempts.pass('u1', 'be-t1');
  expect(await useCase.execute('u1', 'be-t2')).toMatchObject({
    mentorName: 'Carla Menezes',
    position: 2,
    status: 'current',
  });
});

it('shows a passed task as done', async () => {
  const { attempts, useCase } = await setup();
  attempts.pass('u1', 'be-t1');
  expect((await useCase.execute('u1', 'be-t1')).status).toBe('done');
});

it('refuses a locked task', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'be-t2')).rejects.toMatchObject({
    status: 409,
    code: 'task_locked',
  });
});

it('hides tasks of other careers and unknown tasks', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'cl-t1')).rejects.toMatchObject({ code: 'task_not_found' });
  await expect(useCase.execute('u1', 'nope')).rejects.toMatchObject({
    status: 404,
    code: 'task_not_found',
  });
});

it('requires onboarding', async () => {
  const kit = trailKit();
  const useCase = new GetTaskUseCase(kit.database, kit.trails, kit.content);
  await expect(useCase.execute('u1', 'be-t1')).rejects.toMatchObject({
    code: 'onboarding_required',
  });
});
