import { testCareers } from '../../../test/catalog-data';
import { FakeContentRepository } from '../../../test/fakes/content-repository';
import { trailKit } from '../../../test/trail-setup';
import { Trails } from '../trails';
import { GetTrailCompletionUseCase } from './get-trail-completion.use-case';

async function setup() {
  const kit = trailKit();
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  return { ...kit, useCase: new GetTrailCompletionUseCase(kit.database, kit.trails) };
}

it('refuses before the trail is finished', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1')).rejects.toMatchObject({
    status: 409,
    code: 'trail_not_completed',
  });
});

it('counts stages and tasks once everything is passed', async () => {
  const { attempts, useCase } = await setup();
  for (const id of ['be-t1', 'be-t2', 'be-t3', 'be-t4']) attempts.pass('u1', id);
  await expect(useCase.execute('u1')).resolves.toEqual({
    career: { id: 'eixo-prova', name: 'Back-end' },
    stagesCount: 2,
    tasksCount: 4,
  });
});

it('still completes after the career was unpublished', async () => {
  const kit = trailKit();
  const unpublished = testCareers.map((career) =>
    career.id === 'eixo-prova' ? { ...career, published: false } : career,
  );
  const trails = new Trails(new FakeContentRepository(unpublished), kit.enrollments, kit.attempts);
  await kit.database.transaction((tx) =>
    trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  for (const id of ['be-t1', 'be-t2', 'be-t3', 'be-t4']) kit.attempts.pass('u1', id);
  await expect(
    new GetTrailCompletionUseCase(kit.database, trails).execute('u1'),
  ).resolves.toMatchObject({ career: { id: 'eixo-prova' }, stagesCount: 2, tasksCount: 4 });
});
