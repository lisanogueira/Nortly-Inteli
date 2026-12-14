import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeProjectLabRepository } from '../../../test/fakes/project-lab-repository';
import { indicators } from '../domain/rubric';
import { ProjectLabUseCase } from './project-lab.use-case';

function setup() {
  const repository = new FakeProjectLabRepository();
  const useCase = new ProjectLabUseCase(
    fakeDatabase(),
    repository,
    new FakeClock(new Date('2026-12-14T10:00:00Z')),
  );
  return { repository, useCase };
}

function ratings(value: number): Record<string, number> {
  return Object.fromEntries(indicators.map((indicator) => [indicator.id, value]));
}

it('lists the challenges and the rubric indicators', () => {
  const { useCase } = setup();
  const catalog = useCase.catalog();
  expect(catalog.challenges.length).toBeGreaterThanOrEqual(6);
  expect(catalog.indicators).toHaveLength(10);
});

it('weighs the self-assessment like the Eixo Projeto rubric', async () => {
  const { useCase } = setup();
  const session = await useCase.save('ana', {
    challengeId: 'app-da-cantina',
    role: 'relator',
    ratings: ratings(3),
    reflection: 'Ouvi mais do que falei.',
  });
  expect(session.assessment.total).toBe(100);
  expect(session.assessment.competencies.map((score) => score.max)).toEqual([40, 30, 30]);
});

it('points the weakest indicators as the next focus', async () => {
  const { useCase } = setup();
  const session = await useCase.save('ana', {
    challengeId: 'app-da-cantina',
    role: 'facilitador',
    ratings: { ...ratings(2), 'pc-riscos': 0 },
    reflection: '',
  });
  expect(session.assessment.focus).toEqual(['pc-riscos']);
  const list = await useCase.list('ana');
  expect(list.sessions[0]?.challengeTitle).toBe(session.challengeTitle);
});

it('refuses an incomplete self-assessment', async () => {
  const { useCase } = setup();
  await expect(
    useCase.save('ana', {
      challengeId: 'app-da-cantina',
      role: 'relator',
      ratings: { 'col-construir': 3 },
      reflection: '',
    }),
  ).rejects.toThrow('Avalie todos');
});

it('refuses an unknown challenge', async () => {
  const { useCase } = setup();
  await expect(
    useCase.save('ana', {
      challengeId: 'nada',
      role: 'relator',
      ratings: ratings(1),
      reflection: '',
    }),
  ).rejects.toThrow('não encontrado');
});
