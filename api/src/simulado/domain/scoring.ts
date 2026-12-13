import type { BlockState } from './attempt-state';
import { bankQuestion } from './bank';
import type { Area } from './bank-types';
import { blockWeight, difficultyValue, maxPoints } from './exam-rules';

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

export interface GradedAnswer {
  questionId: string;
  area: Area;
  shownChoice: number | null;
  shownCorrect: number;
  isCorrect: boolean;
  discarded: boolean;
}

export function gradeBlock(block: BlockState): GradedAnswer[] {
  return block.questionIds.map((questionId, index) => {
    const question = bankQuestion(questionId);
    const order = block.orders[index] ?? [0, 1, 2, 3, 4];
    const choice = block.answers?.find((answer) => answer.questionId === questionId)?.choice;
    const shownChoice = choice ?? null;
    const discarded = block.discardedId === questionId;
    return {
      questionId,
      area: question.area,
      shownChoice,
      shownCorrect: order.indexOf(question.correctIndex),
      isCorrect: !discarded && shownChoice !== null && order[shownChoice] === question.correctIndex,
      discarded,
    };
  });
}

export function blockResult(block: BlockState): BlockResult {
  const graded = gradeBlock(block);
  const submitted = block.answers !== null;
  const correct = graded.filter((answer) => answer.isCorrect);
  const values = correct
    .map((answer) => difficultyValue[bankQuestion(answer.questionId).difficulty])
    .sort((left, right) => left - right);
  const penalty = submitted && block.discardedId === null && correct.length > 0;
  const kept = penalty ? values.slice(1) : values;
  return {
    number: block.number,
    difficulty: block.difficulty,
    total: block.questionIds.length,
    answered: graded.filter((answer) => !answer.discarded && answer.shownChoice !== null).length,
    correct: correct.length,
    counted: kept.length,
    discarded: block.discardedId !== null,
    penalty,
    submitted,
    points: kept.reduce((sum, value) => sum + value, 0) * blockWeight(block.number),
  };
}

export function estimatedScore(results: BlockResult[]): number {
  const points = results.reduce((sum, result) => sum + result.points, 0);
  return Math.round((points / maxPoints()) * 1000) / 10;
}

export interface AreaResult {
  area: Area;
  correct: number;
  total: number;
}

export function areaResults(blocks: BlockState[]): AreaResult[] {
  const totals = new Map<Area, AreaResult>();
  for (const answer of blocks.flatMap(gradeBlock)) {
    if (answer.discarded) continue;
    const current = totals.get(answer.area) ?? { area: answer.area, correct: 0, total: 0 };
    current.total += 1;
    if (answer.isCorrect) current.correct += 1;
    totals.set(answer.area, current);
  }
  return [...totals.values()].sort((left, right) => left.area.localeCompare(right.area));
}

const stageByArea: Record<Area, string> = {
  aritmetica: 'aritmetica-e-logica',
  'raciocinio-logico': 'aritmetica-e-logica',
  funcoes: 'funcoes-e-modelagem',
  'funcoes-elementares': 'funcoes-e-modelagem',
  combinatoria: 'combinatoria-e-probabilidade',
  probabilidade: 'combinatoria-e-probabilidade',
  estatistica: 'combinatoria-e-probabilidade',
  sequencias: 'sequencias-conjuntos-e-algebra',
  conjuntos: 'sequencias-conjuntos-e-algebra',
  algebra: 'sequencias-conjuntos-e-algebra',
  'sistemas-lineares': 'sequencias-conjuntos-e-algebra',
  'geometria-plana': 'geometria',
  'geometria-espacial': 'geometria',
  'geometria-analitica': 'geometria',
  trigonometria: 'trigonometria-matrizes-e-vetores',
  matrizes: 'trigonometria-matrizes-e-vetores',
  vetores: 'trigonometria-matrizes-e-vetores',
};

export function recommendedStages(areas: AreaResult[]): string[] {
  const weak = areas.filter((area) => area.correct / area.total < 0.6);
  return [...new Set(weak.map((area) => stageByArea[area.area]))];
}
