import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import type { AttemptFacts } from '../domain/attempt-state';
import { attemptView, buildReport, currentBlock, type AttemptView } from '../domain/attempt-view';
import { examDurationMs } from '../domain/exam-rules';
import {
  closeOpenBlocks,
  firstBlock,
  isComplete,
  submitBlock,
  type BlockSubmission,
} from '../domain/progress';
import { SIMULADO_REPOSITORY, type SimuladoRepository } from '../interfaces/simulado.repository';

export interface AttemptSummaryView {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  score: number | null;
}

export interface AttemptListResponse {
  attempts: AttemptSummaryView[];
}

@Injectable()
export class SimuladoUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(SIMULADO_REPOSITORY) private readonly attempts: SimuladoRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  start(userId: string): Promise<AttemptView> {
    return this.database.transaction(async (tx) => {
      const running = await this.attempts.findRunning(tx, userId);
      if (running) {
        const settled = await this.settle(tx, running);
        if (settled.finishedAt === null) return attemptView(settled);
      }
      const at = this.clock.now();
      const attempt: AttemptFacts = {
        id: newId(),
        userId,
        startedAt: at,
        deadlineAt: new Date(at.getTime() + examDurationMs),
        finishedAt: null,
        state: firstBlock(Math.floor(Math.random() * 2_147_483_647)),
      };
      await this.attempts.create(tx, attempt);
      return attemptView(attempt);
    });
  }

  get(userId: string, id: string): Promise<AttemptView> {
    return this.database.transaction(async (tx) =>
      attemptView(await this.settle(tx, await this.owned(tx, userId, id))),
    );
  }

  submit(
    userId: string,
    id: string,
    block: number,
    submission: BlockSubmission,
  ): Promise<AttemptView> {
    return this.database.transaction(async (tx) => {
      const attempt = await this.settle(tx, await this.owned(tx, userId, id));
      if (attempt.finishedAt !== null) return attemptView(attempt);
      if (currentBlock(attempt)?.number !== block) {
        throw new ConflictError('block_closed', 'This block is no longer open');
      }
      const state = submitBlock(attempt.state, submission);
      const finished = isComplete(state) ? this.clock.now() : null;
      const next = { ...attempt, state, finishedAt: finished };
      await this.attempts.save(tx, next, finished ? buildReport(state.blocks).score : null);
      return attemptView(next);
    });
  }

  list(userId: string): Promise<AttemptListResponse> {
    return this.database.transaction(async (tx) => {
      const rows = await this.attempts.listByUser(tx, userId);
      return {
        attempts: rows.map((row) => ({
          id: row.id,
          startedAt: row.startedAt.toISOString(),
          finishedAt: row.finishedAt?.toISOString() ?? null,
          score: row.score,
        })),
      };
    });
  }

  private async owned(tx: Tx, userId: string, id: string): Promise<AttemptFacts> {
    const attempt = await this.attempts.findOwned(tx, userId, id);
    if (!attempt) throw new NotFoundError('Attempt not found', 'attempt_not_found');
    return attempt;
  }

  private async settle(tx: Tx, attempt: AttemptFacts): Promise<AttemptFacts> {
    if (attempt.finishedAt !== null || this.clock.now() < attempt.deadlineAt) return attempt;
    const state = closeOpenBlocks(attempt.state);
    const closed = { ...attempt, state, finishedAt: attempt.deadlineAt };
    await this.attempts.save(tx, closed, buildReport(state.blocks).score);
    return closed;
  }
}
