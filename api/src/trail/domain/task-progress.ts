import { isPassing } from './quiz';

export interface AttemptFact {
  lineageId: string;
  correctCount: number;
  total: number;
  passed: boolean;
  attemptedAt: Date;
}

export interface TaskProgress {
  passed: boolean;
  perfect: boolean;
  failedLastAttempt: boolean;
}

function summarize(attempts: AttemptFact[]): TaskProgress {
  const passedAttempts = attempts.filter((attempt) => attempt.passed && isPassing(attempt));
  const last = attempts.at(-1);
  const passed = passedAttempts.length > 0;
  return {
    passed,
    perfect: passedAttempts.some((attempt) => attempt.correctCount === attempt.total),
    failedLastAttempt: !passed && last !== undefined,
  };
}

export function summarizeAttempts(attempts: readonly AttemptFact[]): Map<string, TaskProgress> {
  const byLineage = new Map<string, AttemptFact[]>();
  const ordered = [...attempts].sort((a, b) => a.attemptedAt.getTime() - b.attemptedAt.getTime());
  for (const attempt of ordered) {
    byLineage.set(attempt.lineageId, [...(byLineage.get(attempt.lineageId) ?? []), attempt]);
  }
  return new Map(
    [...byLineage].map(([lineageId, lineageAttempts]) => [lineageId, summarize(lineageAttempts)]),
  );
}
