import type { AttemptFacts } from '../../src/simulado/interfaces/attempt-record';
import type {
  AttemptSummaryRecord,
  SimuladoRepository,
} from '../../src/simulado/interfaces/simulado.repository';

export class FakeSimuladoRepository implements SimuladoRepository {
  readonly rows = new Map<string, { attempt: AttemptFacts; score: number | null }>();

  create(_tx: unknown, attempt: AttemptFacts): Promise<void> {
    this.rows.set(attempt.id, { attempt, score: null });
    return Promise.resolve();
  }

  findOwned(_tx: unknown, userId: string, id: string): Promise<AttemptFacts | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row?.attempt.userId === userId ? row.attempt : null);
  }

  findRunning(_tx: unknown, userId: string): Promise<AttemptFacts | null> {
    const row = [...this.rows.values()].find(
      (candidate) => candidate.attempt.userId === userId && candidate.attempt.finishedAt === null,
    );
    return Promise.resolve(row?.attempt ?? null);
  }

  save(_tx: unknown, attempt: AttemptFacts, score: number | null): Promise<void> {
    this.rows.set(attempt.id, { attempt, score });
    return Promise.resolve();
  }

  listByUser(_tx: unknown, userId: string): Promise<AttemptSummaryRecord[]> {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((row) => row.attempt.userId === userId)
        .map((row) => ({
          id: row.attempt.id,
          startedAt: row.attempt.startedAt,
          finishedAt: row.attempt.finishedAt,
          score: row.score,
        })),
    );
  }
}
