import { copiedFromOfficial } from '../domain/official-prompts';
import { composePromptText } from '../domain/prompt-draft';
import { TemplatePromptGenerator } from './template-prompt-generator';

const generator = new TemplatePromptGenerator();

it('builds prompts with the Inteli structure and no copied official sentences', async () => {
  for (let seed = 1; seed < 60; seed += 1) {
    const draft = await generator.generate({ seed, avoidTitles: [] });
    const text = composePromptText(draft);
    expect(text.startsWith('Aqui no Inteli, acreditamos que')).toBe(true);
    expect(text.split('\n\n')).toHaveLength(3);
    expect(draft.questions.length).toBeGreaterThanOrEqual(2);
    expect(text).toMatch(/Inteli/u);
    expect(copiedFromOfficial(text)).toBeNull();
  }
});

it('avoids titles the user already has', async () => {
  const first = await generator.generate({ seed: 7, avoidTitles: [] });
  const second = await generator.generate({ seed: 7, avoidTitles: [first.title] });
  expect(second.title).not.toBe(first.title);
});

it('detects an eight-word overlap with an official prompt', () => {
  expect(
    copiedFromOfficial(
      'Texto meu. Olhando para a sua história, compartilhe o que te faz único(a) agora.',
    ),
  ).not.toBeNull();
  expect(copiedFromOfficial('Um texto completamente novo sobre outra coisa.')).toBeNull();
});

it('keeps the authored prompts original', async () => {
  const { essayPrompts } = await import('../domain/essay-prompts');
  for (const prompt of essayPrompts) expect(copiedFromOfficial(prompt.text)).toBeNull();
});
