import { trailKit } from '../../../test/trail-setup';
import { ReportRecommendationUseCase } from './report-recommendation.use-case';
import { SetRecommendationHelpedUseCase } from './set-recommendation-helped.use-case';

async function setup() {
  const kit = trailKit();
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  return {
    ...kit,
    helped: new SetRecommendationHelpedUseCase(
      kit.database,
      kit.clock,
      kit.trails,
      kit.content,
      kit.feedback,
    ),
    useCase: new ReportRecommendationUseCase(
      kit.database,
      kit.clock,
      kit.trails,
      kit.content,
      kit.feedback,
      kit.cases.moderation,
    ),
  };
}

it('reports a recommendation without losing the helped mark', async () => {
  const { feedback, helped, useCase } = await setup();
  await helped.execute('u1', 'be-s1', true);
  await useCase.execute('u1', 'be-s1');
  expect(feedback.rows.get('be-s1-r1:u1')).toEqual({ helped: true, reported: true });
});

it('rejects a stage of another career', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'cl-s1')).rejects.toMatchObject({ code: 'stage_not_found' });
});

it('rejects a stage without recommendation', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'be-s2')).rejects.toMatchObject({
    code: 'recommendation_not_found',
  });
});

it('opens a recommendation case with the default reason', async () => {
  const { cases, useCase } = await setup();
  await useCase.execute('u1', 'be-s1');
  expect(cases.repository.cases).toHaveLength(1);
  expect(cases.repository.cases[0]).toMatchObject({
    targetType: 'recommendation',
    targetId: 'be-s1-r1',
    status: 'open',
    reportCount: 1,
    reasons: { other: 1 },
  });
  expect(cases.repository.cases[0]?.evidence?.excerpt).toEqual(expect.any(String));
});

it('uses the informed reason and adds other reporters to the same case', async () => {
  const { cases, database, trails, useCase } = await setup();
  await database.transaction((tx) =>
    trails.enroll(tx, 'u2', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  await useCase.execute('u1', 'be-s1', 'spam');
  await useCase.execute('u2', 'be-s1', 'offensive');
  expect(cases.repository.cases).toHaveLength(1);
  expect(cases.repository.cases[0]).toMatchObject({
    reportCount: 2,
    reasons: { spam: 1, offensive: 1 },
  });
});

it('does not count the same reporter twice', async () => {
  const { cases, useCase } = await setup();
  await useCase.execute('u1', 'be-s1', 'spam');
  await useCase.execute('u1', 'be-s1', 'offensive');
  expect(cases.repository.cases[0]?.reportCount).toBe(1);
});
