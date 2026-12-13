import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeEssayRepository } from '../../../test/fakes/essay-repository';
import { FakeGeneratedPromptRepository } from '../../../test/fakes/generated-prompt-repository';
import type { GeneratedDraft, PromptGenerator } from '../interfaces/prompt-generator';
import { TemplatePromptGenerator } from '../services/template-prompt-generator';
import { EssaysUseCase } from './essays.use-case';
import { dailyPromptLimit, GeneratePromptUseCase } from './generate-prompt.use-case';

const copied: GeneratedDraft = {
  title: 'Cópia',
  framing:
    'Aqui no Inteli, acreditamos que jornadas de transformação são impulsionadas por desafios que nos movem.',
  invitation: 'Conte uma experiência.',
  questions: ['O que você fez?', 'E depois?'],
  focus: 'Teste',
  tips: ['a', 'b'],
};

function setup(primary: PromptGenerator) {
  const prompts = new FakeGeneratedPromptRepository();
  const clock = new FakeClock(new Date('2026-12-13T10:00:00Z'));
  const database = fakeDatabase();
  const useCase = new GeneratePromptUseCase(
    database,
    prompts,
    primary,
    new TemplatePromptGenerator(),
    clock,
  );
  const essays = new EssaysUseCase(database, new FakeEssayRepository(), prompts, clock);
  return { prompts, useCase, essays };
}

it('saves a generated prompt the user can write about', async () => {
  const { useCase, essays } = setup(new TemplatePromptGenerator());
  const prompt = await useCase.execute('ana');
  expect(prompt.kind).toBe('gerado');
  expect(prompt.text.startsWith('Aqui no Inteli, acreditamos que')).toBe(true);
  expect(prompt.tips).toHaveLength(3);
  const listed = await essays.prompts('ana');
  expect(listed.prompts[0]?.id).toBe(prompt.id);
  const essay = await essays.create('ana', { promptId: prompt.id });
  expect(essay.prompt.text).toBe(prompt.text);
  await expect(essays.create('bia', { promptId: prompt.id })).rejects.toThrow(
    'Unknown essay prompt',
  );
});

it('falls back to the templates when the model copies an official prompt', async () => {
  const { useCase, prompts } = setup({ modelId: 'model', generate: () => Promise.resolve(copied) });
  await useCase.execute('ana');
  expect(prompts.rows[0]?.modelId).toBe('template-v1');
});

it('falls back to the templates when the model fails', async () => {
  const { useCase, prompts } = setup({
    modelId: 'model',
    generate: () => Promise.reject(new Error('down')),
  });
  await useCase.execute('ana');
  expect(prompts.rows[0]?.modelId).toBe('template-v1');
});

it('stops after the daily limit', async () => {
  const { useCase } = setup(new TemplatePromptGenerator());
  for (let index = 0; index < dailyPromptLimit; index += 1) await useCase.execute('ana');
  await expect(useCase.execute('ana')).rejects.toThrow('Daily prompt limit reached');
});
