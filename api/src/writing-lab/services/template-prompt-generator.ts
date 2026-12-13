import type {
  GeneratedDraft,
  PromptGenerator,
  PromptGeneratorInput,
} from '../interfaces/prompt-generator';
import { closingQuestions, culturalAnchors, promptThemes } from './prompt-templates';

function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function pick<T>(items: readonly T[], next: () => number): T {
  const item = items[Math.floor(next() * items.length)];
  if (item === undefined) throw new Error('empty template list');
  return item;
}

function draftFor(seed: number): GeneratedDraft {
  const next = random(seed);
  const theme = pick(promptThemes, next);
  const anchor = next() < 0.4 ? pick(culturalAnchors, next) : null;
  const closing = pick(closingQuestions, next);
  return {
    title: anchor ? `${theme.title}: ${anchor.titleSuffix}` : theme.title,
    framing: theme.framing,
    invitation: anchor ? `${anchor.text} ${theme.invitation}` : theme.invitation,
    questions: [theme.reaction, closing],
    focus: theme.focus,
    tips: [...theme.tips],
  };
}

export class TemplatePromptGenerator implements PromptGenerator {
  readonly modelId = 'template-v1';

  generate(input: PromptGeneratorInput): Promise<GeneratedDraft> {
    const avoid = new Set(input.avoidTitles);
    let draft = draftFor(input.seed);
    for (let offset = 1; offset < 20 && avoid.has(draft.title); offset += 1) {
      draft = draftFor(input.seed + offset * 7919);
    }
    return Promise.resolve(draft);
  }
}
