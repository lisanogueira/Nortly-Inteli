export type CriterionKey =
  'gramatica' | 'coesao' | 'coerencia' | 'tese' | 'evidencias' | 'perspectivas' | 'storytelling';

export type CriterionLevel = 'forte' | 'em_desenvolvimento' | 'atencao';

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

export type StructureMove = 'gancho' | 'conflito' | 'acao' | 'virada';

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
