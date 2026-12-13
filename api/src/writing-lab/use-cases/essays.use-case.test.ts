import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeEssayRepository } from '../../../test/fakes/essay-repository';
import { FakeGeneratedPromptRepository } from '../../../test/fakes/generated-prompt-repository';
import { EssaysUseCase } from './essays.use-case';

function setup() {
  const repository = new FakeEssayRepository();
  const useCase = new EssaysUseCase(
    fakeDatabase(),
    repository,
    new FakeGeneratedPromptRepository(),
    new FakeClock(new Date('2026-12-13T10:00:00Z')),
  );
  return { repository, useCase };
}

it('lists the six authored prompts', async () => {
  const { useCase } = setup();
  expect((await useCase.prompts('ana')).prompts).toHaveLength(6);
});

it('creates an essay with the prompt title and saves numbered versions', async () => {
  const { useCase } = setup();
  const created = await useCase.create('ana', { promptId: 'um-nao-que-mudou-tudo' });
  expect(created.title).toBe('Um "não" que mudou tudo');
  await useCase.saveVersion('ana', created.id, 'Primeira versão do texto.');
  const view = await useCase.saveVersion('ana', created.id, 'Segunda versão, um pouco maior.');
  expect(view.versions.map((version) => version.number)).toEqual([1, 2]);
  expect(view.versions[1]?.stats.wordCount).toBe(5);
  expect(view.disclaimer).toMatch(/não é nem prevê a nota oficial/u);
  const list = await useCase.list('ana');
  expect(list.essays[0]).toMatchObject({ versionCount: 2, lastWordCount: 5 });
});

it('rejects unknown prompts and essays owned by someone else', async () => {
  const { useCase } = setup();
  await expect(useCase.create('ana', { promptId: 'nao-existe' })).rejects.toThrow(
    'Unknown essay prompt',
  );
  const created = await useCase.create('ana', {
    promptId: 'um-nao-que-mudou-tudo',
    title: 'Meu texto',
  });
  expect(created.title).toBe('Meu texto');
  await expect(useCase.get('bia', created.id)).rejects.toThrow('Essay not found');
});
