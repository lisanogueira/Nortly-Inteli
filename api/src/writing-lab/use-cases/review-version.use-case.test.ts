import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeEssayRepository } from '../../../test/fakes/essay-repository';
import { FakeGeneratedPromptRepository } from '../../../test/fakes/generated-prompt-repository';
import type { EssayReview, EssayReviewer } from '../interfaces/essay-reviewer';
import { EssaysUseCase } from './essays.use-case';
import { dailyReviewLimit, ReviewVersionUseCase } from './review-version.use-case';

const invented: EssayReview = {
  summary: 'ok',
  criteria: [
    {
      key: 'tese',
      level: 'em_desenvolvimento',
      observations: [
        { quote: 'fui reprovado', comment: 'c', question: 'q' },
        { quote: 'frase que a IA inventou', comment: 'c', question: 'q' },
      ],
    },
  ],
  structure: [],
  nextSteps: [],
};

function setup() {
  const repository = new FakeEssayRepository();
  const clock = new FakeClock(new Date('2026-12-13T10:00:00Z'));
  const database = fakeDatabase();
  const essays = new EssaysUseCase(
    database,
    repository,
    new FakeGeneratedPromptRepository(),
    clock,
  );
  const reviewer: EssayReviewer = { modelId: 'fake', review: () => Promise.resolve(invented) };
  const useCase = new ReviewVersionUseCase(database, repository, reviewer, essays, clock);
  return { essays, useCase };
}

it('keeps only observations grounded in the text', async () => {
  const { essays, useCase } = setup();
  const essay = await essays.create('ana', { promptId: 'um-nao-que-mudou-tudo' });
  await essays.saveVersion('ana', essay.id, 'Eu fui reprovado e voltei.');
  const view = await useCase.execute('ana', essay.id, 1);
  const observations = view.versions[0]?.review?.criteria[0]?.observations ?? [];
  expect(observations.map((item) => item.quote)).toEqual(['fui reprovado']);
  expect(view.versions[0]?.reviewedAt).toBe('2026-12-13T10:00:00.000Z');
});

it('fails for a missing version', async () => {
  const { essays, useCase } = setup();
  const essay = await essays.create('ana', { promptId: 'um-nao-que-mudou-tudo' });
  await expect(useCase.execute('ana', essay.id, 3)).rejects.toThrow('Version not found');
});

it('stops after the daily review limit', async () => {
  const { essays, useCase } = setup();
  const essay = await essays.create('ana', { promptId: 'um-nao-que-mudou-tudo' });
  await essays.saveVersion('ana', essay.id, 'Eu fui reprovado.');
  for (let index = 0; index < dailyReviewLimit; index += 1) {
    await essays.saveVersion('ana', essay.id, 'Eu fui reprovado.');
    await useCase.execute('ana', essay.id, index + 1);
  }
  await expect(useCase.execute('ana', essay.id, dailyReviewLimit + 1)).rejects.toThrow(
    'Daily review limit reached',
  );
});
