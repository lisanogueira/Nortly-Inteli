import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Tx } from '../../database/tx';
import type {
  InterviewRepository,
  InterviewSessionRecord,
} from '../interfaces/interview.repository';
import type { Suggestion } from '../interfaces/suggestion';

const suggestionsSchema = z.array(
  z.object({
    id: z.string(),
    priority: z.enum(['high', 'medium', 'low']),
    title: z.string(),
    body: z.string(),
  }),
);

interface InterviewSessionRow {
  id: string;
  userId: string;
  questionIds: string[];
  startedAt: Date;
  completedAt: Date | null;
  score: number | null;
  suggestions: unknown;
}

function toRecord(row: InterviewSessionRow): InterviewSessionRecord {
  return {
    id: row.id,
    userId: row.userId,
    questionIds: row.questionIds,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    score: row.score,
    suggestions: row.suggestions === null ? null : suggestionsSchema.parse(row.suggestions),
  };
}

function plain(suggestions: Suggestion[]) {
  return suggestions.map(({ id, priority, title, body }) => ({ id, priority, title, body }));
}

@Injectable()
export class PrismaInterviewRepository implements InterviewRepository {
  async questionsFor(
    tx: Tx,
    careerId: string,
    limit: number,
  ): Promise<{ id: string; prompt: string }[]> {
    const rows = await tx.interviewQuestion.findMany({
      where: { careerId },
      orderBy: { position: 'asc' },
      take: limit,
    });
    return rows.map((row) => ({ id: row.id, prompt: row.prompt }));
  }

  async deletePending(tx: Tx, userId: string): Promise<void> {
    await tx.interviewSession.deleteMany({ where: { userId, completedAt: null } });
  }

  async create(
    tx: Tx,
    session: Pick<InterviewSessionRecord, 'id' | 'userId' | 'questionIds' | 'startedAt'>,
  ): Promise<void> {
    await tx.interviewSession.create({ data: session });
  }

  async findPending(tx: Tx, userId: string, id: string): Promise<InterviewSessionRecord | null> {
    const row = await tx.interviewSession.findFirst({ where: { id, userId, completedAt: null } });
    return row ? toRecord(row) : null;
  }

  async complete(
    tx: Tx,
    userId: string,
    id: string,
    result: { score: number; suggestions: Suggestion[]; at: Date },
  ): Promise<boolean> {
    const { count } = await tx.interviewSession.updateMany({
      where: { id, userId, completedAt: null },
      data: {
        completedAt: result.at,
        score: result.score,
        suggestions: plain(result.suggestions),
      },
    });
    return count === 1;
  }

  async deletePendingById(tx: Tx, userId: string, id: string): Promise<void> {
    await tx.interviewSession.deleteMany({ where: { id, userId, completedAt: null } });
  }

  countCompleted(tx: Tx, userId: string): Promise<number> {
    return tx.interviewSession.count({ where: { userId, completedAt: { not: null } } });
  }

  async deleteAll(tx: Tx, userId: string): Promise<void> {
    await tx.interviewSession.deleteMany({ where: { userId } });
  }
}
