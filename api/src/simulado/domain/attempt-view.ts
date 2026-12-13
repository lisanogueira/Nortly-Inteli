import type { AttemptFacts, BlockState } from './attempt-state';
import { bankQuestion } from './bank';
import type { Area } from './bank-types';
import { blockCount, examDurationMs } from './exam-rules';
import {
  areaResults,
  blockResult,
  estimatedScore,
  gradeBlock,
  recommendedStages,
  type AreaResult,
  type BlockResult,
} from './scoring';

export interface QuestionView {
  id: string;
  prompt: string;
  options: string[];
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

export type AttemptView =
  | {
      id: string;
      status: 'running';
      startedAt: string;
      deadlineAt: string;
      durationMs: number;
      block: { number: number; total: number; questions: QuestionView[] };
    }
  | {
      id: string;
      status: 'finished';
      startedAt: string;
      finishedAt: string;
      report: SimuladoReport;
    };

function questionView(block: BlockState, index: number): QuestionView {
  const id = block.questionIds[index] ?? '';
  const question = bankQuestion(id);
  const order = block.orders[index] ?? [0, 1, 2, 3, 4];
  return {
    id,
    prompt: question.prompt,
    options: order.map((original) => question.options[original] ?? ''),
  };
}

export function currentBlock(facts: AttemptFacts): BlockState | undefined {
  return facts.state.blocks.find((block) => block.answers === null);
}

export function buildReport(blocks: BlockState[]): SimuladoReport {
  const results = blocks.map(blockResult);
  const areas = areaResults(blocks);
  return {
    score: estimatedScore(results),
    blocks: results,
    areas,
    recommendedStages: recommendedStages(areas),
    review: blocks.flatMap((block) =>
      gradeBlock(block).map((graded, index) => ({
        ...questionView(block, index),
        block: block.number,
        area: graded.area,
        choice: graded.shownChoice,
        correct: graded.shownCorrect,
        discarded: graded.discarded,
        explanation: bankQuestion(graded.questionId).explanation,
      })),
    ),
  };
}

export function attemptView(facts: AttemptFacts): AttemptView {
  const block = currentBlock(facts);
  if (facts.finishedAt !== null || !block) {
    return {
      id: facts.id,
      status: 'finished',
      startedAt: facts.startedAt.toISOString(),
      finishedAt: (facts.finishedAt ?? facts.deadlineAt).toISOString(),
      report: buildReport(facts.state.blocks),
    };
  }
  return {
    id: facts.id,
    status: 'running',
    startedAt: facts.startedAt.toISOString(),
    deadlineAt: facts.deadlineAt.toISOString(),
    durationMs: examDurationMs,
    block: {
      number: block.number,
      total: blockCount,
      questions: block.questionIds.map((_, index) => questionView(block, index)),
    },
  };
}
