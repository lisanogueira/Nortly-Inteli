import { rubricTip, type EssayPrompt } from './essay-prompts';

export interface PromptDraft {
  title: string;
  framing: string;
  invitation: string;
  questions: string[];
  focus: string;
  tips: string[];
}

export function composePromptText(draft: PromptDraft): string {
  return [
    draft.framing.trim(),
    draft.invitation.trim(),
    draft.questions.map((q) => q.trim()).join(' '),
  ].join('\n\n');
}

export function promptTips(draft: PromptDraft): string[] {
  const own = draft.tips.filter((tip) => tip.trim().length > 0).slice(0, 2);
  return [...own, rubricTip];
}

export interface GeneratedPromptFacts {
  id: string;
  title: string;
  text: string;
  focus: string;
  tips: string[];
}

export function generatedPromptView(row: GeneratedPromptFacts): EssayPrompt {
  return {
    id: row.id,
    kind: 'gerado',
    title: row.title,
    text: row.text,
    focus: row.focus,
    tips: row.tips,
  };
}
