import { trailKit } from '../../../test/trail-setup';
import { GetStageUseCase } from './get-stage.use-case';

async function setup() {
  const kit = trailKit();
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  const useCase = new GetStageUseCase(kit.database, kit.trails, kit.content, kit.feedback);
  return { ...kit, useCase };
}

it('describes the current stage with resources and the recommendation', async () => {
  const { useCase } = await setup();
  const stage = await useCase.execute('u1', 'be-s1');
  expect(stage).toMatchObject({
    id: 'be-s1',
    index: 1,
    careerName: 'Back-end',
    tasksDone: 0,
    tasksTotal: 2,
    xpSoFar: 0,
    recommendation: {
      mentorName: 'Carla Menezes',
      helpedCount: 0,
      helpedByMe: false,
      reported: false,
    },
  });
  expect(stage.tasks.map((task) => task.status)).toEqual(['current', 'locked']);
  expect(stage.materials).toHaveLength(1);
  expect(stage.certifications).toHaveLength(1);
});

it('sums the xp of the passed tasks', async () => {
  const { attempts, useCase } = await setup();
  attempts.pass('u1', 'be-t1');
  const stage = await useCase.execute('u1', 'be-s1');
  expect(stage).toMatchObject({ tasksDone: 1, xpSoFar: 30 });
});

it('shows a later stage fully locked without a recommendation', async () => {
  const { useCase } = await setup();
  const stage = await useCase.execute('u1', 'be-s2');
  expect(stage.tasks.every((task) => task.status === 'locked')).toBe(true);
  expect(stage.recommendation).toBeNull();
});

it('hides stages of other careers', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'cl-s1')).rejects.toMatchObject({
    status: 404,
    code: 'stage_not_found',
  });
});

it('counts helped and reported feedback per user', async () => {
  const { feedback, useCase } = await setup();
  await feedback.setHelped(undefined, 'be-s1-r1', 'u1', true);
  await feedback.setHelped(undefined, 'be-s1-r1', 'u2', true);
  await feedback.markReported(undefined, 'be-s1-r1', 'u2');
  const mine = await useCase.execute('u1', 'be-s1');
  expect(mine.recommendation).toMatchObject({ helpedCount: 2, helpedByMe: true, reported: false });
});

it('requires onboarding', async () => {
  const kit = trailKit();
  const useCase = new GetStageUseCase(kit.database, kit.trails, kit.content, kit.feedback);
  await expect(useCase.execute('u1', 'be-s1')).rejects.toMatchObject({
    code: 'onboarding_required',
  });
});
