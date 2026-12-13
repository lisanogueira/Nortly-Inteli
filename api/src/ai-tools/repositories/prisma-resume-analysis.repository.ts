import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type { AtsCheck } from '../interfaces/ats-check';
import type {
  ComparableAnalysisQuery,
  ResumeAnalysisRecord,
  ResumeAnalysisRepository,
} from '../interfaces/resume-analysis.repository';

const suggestionsSchema = z.array(
  z.object({
    id: z.string(),
    priority: z.enum(['high', 'medium', 'low']),
    title: z.string(),
    body: z.string(),
    quote: z.string().nullable().default(null),
    rewrite: z.string().nullable().default(null),
  }),
);

const gapsSchema = z.array(z.object({ skill: z.string(), stageId: z.string().nullable() }));

const jobMatchSchema = z.object({
  keywordCoverage: z.number(),
  missingRequired: z.array(z.string()),
  termsToAdopt: z.array(z.object({ from: z.string(), to: z.string() })),
});

const atsChecksSchema = z.array(
  z.object({
    id: z.enum(['email', 'phone', 'sections', 'length']),
    ok: z.boolean(),
    message: z.string(),
  }),
);

interface ResumeAnalysisRow {
  id: string;
  userId: string;
  score: number;
  suggestions: unknown;
  verdict: string | null;
  gaps: unknown;
  jobMatch: unknown;
  atsChecks: unknown;
  modelId: string | null;
  careerId: string | null;
  withJobDescription: boolean | null;
  createdAt: Date;
}

function toRecord(row: ResumeAnalysisRow): ResumeAnalysisRecord {
  const atsChecks: AtsCheck[] = row.atsChecks == null ? [] : atsChecksSchema.parse(row.atsChecks);
  return {
    id: row.id,
    userId: row.userId,
    score: row.score,
    suggestions: suggestionsSchema.parse(row.suggestions),
    verdict: row.verdict,
    gaps: row.gaps == null ? [] : gapsSchema.parse(row.gaps),
    jobMatch: row.jobMatch == null ? null : jobMatchSchema.parse(row.jobMatch),
    atsChecks,
    modelId: row.modelId,
    careerId: row.careerId,
    withJobDescription: row.withJobDescription,
    createdAt: row.createdAt,
  };
}

@Injectable()
export class PrismaResumeAnalysisRepository implements ResumeAnalysisRepository {
  async create(tx: Tx, record: ResumeAnalysisRecord): Promise<void> {
    await tx.resumeAnalysis.create({
      data: {
        ...record,
        suggestions: record.suggestions.map((suggestion) => ({ ...suggestion })),
        gaps: record.gaps.map((gap) => ({ ...gap })),
        jobMatch: record.jobMatch
          ? {
              keywordCoverage: record.jobMatch.keywordCoverage,
              missingRequired: record.jobMatch.missingRequired,
              termsToAdopt: record.jobMatch.termsToAdopt.map((term) => ({ ...term })),
            }
          : Prisma.JsonNull,
        atsChecks: record.atsChecks.map((check) => ({ ...check })),
      },
    });
  }

  async latest(tx: Tx, userId: string): Promise<ResumeAnalysisRecord | null> {
    const row = await tx.resumeAnalysis.findFirst({
      where: { userId, modelId: { not: null } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return row ? toRecord(row) : null;
  }

  async previousComparable(
    tx: Tx,
    query: ComparableAnalysisQuery,
  ): Promise<ResumeAnalysisRecord | null> {
    const row = await tx.resumeAnalysis.findFirst({
      where: {
        userId: query.userId,
        modelId: { not: null },
        careerId: query.careerId,
        withJobDescription: query.withJobDescription,
        createdAt: { lt: query.before },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return row ? toRecord(row) : null;
  }

  count(tx: Tx, userId: string): Promise<number> {
    return tx.resumeAnalysis.count({ where: { userId } });
  }

  async deleteAll(tx: Tx, userId: string): Promise<void> {
    await tx.resumeAnalysis.deleteMany({ where: { userId } });
  }
}
