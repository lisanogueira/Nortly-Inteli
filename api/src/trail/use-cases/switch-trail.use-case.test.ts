import { testCareers } from '../../../test/catalog-data';
import { FakeContentRepository } from '../../../test/fakes/content-repository';
import { trailKit } from '../../../test/trail-setup';
import { Trails } from '../trails';
import { SwitchTrailUseCase } from './switch-trail.use-case';

const at = new Date('2026-10-21T15:00:00Z');

async function setup(careers = testCareers) {
  const kit = trailKit();
  const content = new FakeContentRepository(careers);
  const trails = new Trails(content, kit.enrollments, kit.attempts);
  await kit.database.transaction((tx) => trails.enroll(tx, 'u1', 'eixo-prova', at));
  kit.enrollments.calls.length = 0;
  const useCase = new SwitchTrailUseCase(kit.database, trails, content, kit.enrollments);
  return { ...kit, useCase };
}

it('returns the current trail when switching to the active career', async () => {
  const { enrollments, useCase } = await setup();
  const trail = await useCase.execute('u1', 'eixo-prova');
  expect(trail).toMatchObject({ career: { id: 'eixo-prova' }, stage: { id: 'be-s1' } });
  expect(enrollments.calls).not.toContain('switchCareer');
});

it('switches and returns the trail of the new career', async () => {
  const { enrollments, useCase } = await setup();
  const trail = await useCase.execute('u1', 'eixo-perfil');
  expect(trail).toMatchObject({
    career: { id: 'eixo-perfil', name: 'Cloud' },
    stage: { id: 'cl-s1' },
  });
  expect(enrollments.enrollments.get('u1')).toBe('eixo-perfil');
});

it('rejects an unknown or unpublished career', async () => {
  const { enrollments, useCase } = await setup();
  await expect(useCase.execute('u1', 'nope')).rejects.toMatchObject({
    status: 404,
    code: 'career_not_found',
  });
  await expect(useCase.execute('u1', 'simulado-adaptativo')).rejects.toMatchObject({
    status: 404,
    code: 'career_not_found',
  });
  expect(enrollments.enrollments.get('u1')).toBe('eixo-prova');
});

it('rejects a published career without a current revision', async () => {
  const bare = testCareers.map((career) =>
    career.id === 'eixo-perfil' ? { ...career, revisionId: null } : career,
  );
  const { useCase } = await setup(bare);
  await expect(useCase.execute('u1', 'eixo-perfil')).rejects.toMatchObject({
    code: 'career_not_found',
  });
});

it('takes the user lock before reading the enrollment', async () => {
  const { enrollments, useCase } = await setup();
  await useCase.execute('u1', 'eixo-perfil');
  expect(enrollments.calls.slice(0, 2)).toEqual(['lock', 'find']);
});

it('requires onboarding', async () => {
  const kit = trailKit();
  const content = new FakeContentRepository();
  const trails = new Trails(content, kit.enrollments, kit.attempts);
  const useCase = new SwitchTrailUseCase(kit.database, trails, content, kit.enrollments);
  await expect(useCase.execute('u1', 'eixo-perfil')).rejects.toMatchObject({
    status: 409,
    code: 'onboarding_required',
  });
});
