import { trailKit } from '../../../test/trail-setup';
import { SetRecommendationHelpedUseCase } from './set-recommendation-helped.use-case';

async function setup() {
  const kit = trailKit();
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  return {
    ...kit,
    useCase: new SetRecommendationHelpedUseCase(
      kit.database,
      kit.clock,
      kit.trails,
      kit.content,
      kit.feedback,
    ),
  };
}

it('marks and unmarks a recommendation as helpful', async () => {
  const { feedback, useCase } = await setup();
  await useCase.execute('u1', 'be-s1', true);
  expect(feedback.rows.get('be-s1-r1:u1')).toEqual({ helped: true, reported: false });
  await useCase.execute('u1', 'be-s1', false);
  expect(feedback.rows.get('be-s1-r1:u1')).toEqual({ helped: false, reported: false });
});

it('rejects a stage of another career', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'cl-s1', true)).rejects.toMatchObject({
    status: 404,
    code: 'stage_not_found',
  });
});

it('rejects a stage without recommendation', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'be-s2', true)).rejects.toMatchObject({
    status: 404,
    code: 'recommendation_not_found',
  });
});
