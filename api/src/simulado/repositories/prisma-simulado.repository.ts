import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Tx } from '../../database/tx';
import type { AttemptFacts, AttemptState } from '../interfaces/attempt-record';
import type { AttemptSummaryRecord, SimuladoRepository } from '../interfaces/simulado.repository';

const stateSchema = z.object({
  seed: z.number(),
  blocks: z.array(
    z.object({
      number: z.number(),
      difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      questionIds: z.array(z.string()),
      orders: z.array(z.array(z.number())),
      answers: z
        .array(z.object({ questionId: z.string(), choice: z.number().nullable() }))
        .nullable(),
      discardedId: z.string().nullable(),
    }),
  ),
}) satisfies z.ZodType<AttemptState>;

interface AttemptRow {
  id: string;
  userId: string;
  startedAt: Date;
  deadlineAt: Date;
  finishedAt: Date | null;
  state: unknown;
}

function toFacts(row: AttemptRow): AttemptFacts {
  return {
    id: row.id,
    userId: row.userId,
    startedAt: row.startedAt,
    deadlineAt: row.deadlineAt,
    finishedAt: row.finishedAt,
    state: stateSchema.parse(row.state),
  };
}

function json(state: AttemptState): object {
  return JSON.parse(JSON.stringify(state)) as object;
}

@Injectable()
export class PrismaSimuladoRepository implements SimuladoRepository {
  async create(tx: Tx, attempt: AttemptFacts): Promise<void> {
    await tx.simuladoAttempt.create({ data: { ...attempt, state: json(attempt.state) } });
  }

  async findOwned(tx: Tx, userId: string, id: string): Promise<AttemptFacts | null> {
    const row = await tx.simuladoAttempt.findFirst({ where: { id, userId } });
    return row ? toFacts(row) : null;
  }

  async findRunning(tx: Tx, userId: string): Promise<AttemptFacts | null> {
    const row = await tx.simuladoAttempt.findFirst({
      where: { userId, finishedAt: null },
      orderBy: { startedAt: 'desc' },
    });
    return row ? toFacts(row) : null;
  }

  async save(tx: Tx, attempt: AttemptFacts, score: number | null): Promise<void> {
    await tx.simuladoAttempt.update({
      where: { id: attempt.id },
      data: { state: json(attempt.state), finishedAt: attempt.finishedAt, score },
    });
  }

  listByUser(tx: Tx, userId: string): Promise<AttemptSummaryRecord[]> {
    return tx.simuladoAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: 'desc' },
      take: 20,
      select: { id: true, startedAt: true, finishedAt: true, score: true },
    });
  }
}
