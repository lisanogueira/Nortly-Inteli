export type CriterionKey =
  'gramatica' | 'coesao' | 'coerencia' | 'tese' | 'evidencias' | 'perspectivas' | 'storytelling';

export type CriterionLevel = 'forte' | 'em_desenvolvimento' | 'atencao';

export type StructureMove = 'gancho' | 'conflito' | 'acao' | 'virada';

export type PromptKind = 'autoral' | 'gerado';

export interface EssayPrompt {
  id: string;
  kind: PromptKind;
  title: string;
  text: string;
  focus: string;
  tips: string[];
}

export interface Observation {
  quote: string;
  comment: string;
  question: string;
}

export interface CriterionReview {
  key: CriterionKey;
  level: CriterionLevel;
  observations: Observation[];
}

export interface StructureReview {
  move: StructureMove;
  present: boolean;
  quote: string | null;
}

export interface EssayReview {
  summary: string;
  criteria: CriterionReview[];
  structure: StructureReview[];
  nextSteps: string[];
}

export interface EssayStats {
  wordCount: number;
  paragraphCount: number;
  sentenceCount: number;
  averageSentenceWords: number;
  longSentences: number;
  withinLimit: boolean;
}

export interface EssayVersion {
  number: number;
  text: string;
  stats: EssayStats;
  review: EssayReview | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface EvolutionPoint {
  number: number;
  wordCount: number;
  createdAt: string;
  levels: Partial<Record<CriterionKey, CriterionLevel>>;
}

export interface CriterionChange {
  key: CriterionKey;
  from: CriterionLevel;
  to: CriterionLevel;
  direction: 'melhorou' | 'piorou' | 'manteve';
}

export interface Essay {
  id: string;
  title: string;
  prompt: EssayPrompt;
  versions: EssayVersion[];
  evolution: EvolutionPoint[];
  lastChanges: CriterionChange[];
  disclaimer: string;
}

export interface EssaySummary {
  id: string;
  promptId: string;
  title: string;
  updatedAt: string;
  versionCount: number;
  lastWordCount: number | null;
}
