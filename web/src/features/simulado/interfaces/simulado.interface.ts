export type Area =
  | 'aritmetica'
  | 'algebra'
  | 'combinatoria'
  | 'conjuntos'
  | 'estatistica'
  | 'funcoes'
  | 'funcoes-elementares'
  | 'geometria-analitica'
  | 'geometria-espacial'
  | 'geometria-plana'
  | 'matrizes'
  | 'probabilidade'
  | 'raciocinio-logico'
  | 'sequencias'
  | 'sistemas-lineares'
  | 'trigonometria'
  | 'vetores';

export interface QuestionView {
  id: string;
  prompt: string;
  options: string[];
}

export interface BlockResult {
  number: number;
  difficulty: number;
  total: number;
  answered: number;
  correct: number;
  counted: number;
  discarded: boolean;
  penalty: boolean;
  submitted: boolean;
  points: number;
}

export interface AreaResult {
  area: Area;
  correct: number;
  total: number;
}

export interface ReviewItem extends QuestionView {
  block: number;
  area: Area;
  choice: number | null;
  correct: number;
  discarded: boolean;
  explanation: string;
}

export interface SimuladoReport {
  score: number;
  blocks: BlockResult[];
  areas: AreaResult[];
  recommendedStages: string[];
  review: ReviewItem[];
}

export interface RunningAttempt {
  id: string;
  status: 'running';
  startedAt: string;
  deadlineAt: string;
  durationMs: number;
  block: { number: number; total: number; questions: QuestionView[] };
}

export interface FinishedAttempt {
  id: string;
  status: 'finished';
  startedAt: string;
  finishedAt: string;
  report: SimuladoReport;
}

export type Attempt = RunningAttempt | FinishedAttempt;

export interface AttemptSummary {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  score: number | null;
}

export interface BlockAnswerInput {
  questionId: string;
  choice: number | null;
}
