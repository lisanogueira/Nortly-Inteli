export interface GeneratedDraft {
  title: string;
  framing: string;
  invitation: string;
  questions: string[];
  focus: string;
  tips: string[];
}

export interface PromptGeneratorInput {
  seed: number;
  avoidTitles: string[];
}

export interface PromptGenerator {
  readonly modelId: string;
  generate(input: PromptGeneratorInput): Promise<GeneratedDraft>;
}

export const PROMPT_GENERATOR = Symbol('PROMPT_GENERATOR');
export const FALLBACK_PROMPT_GENERATOR = Symbol('FALLBACK_PROMPT_GENERATOR');
