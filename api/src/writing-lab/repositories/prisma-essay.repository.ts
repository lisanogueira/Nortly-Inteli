import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Tx } from '../../database/tx';
import type { EssayReview } from '../interfaces/essay-reviewer';
import type {
  EssayRecord,
  EssayRepository,
  EssaySummaryRecord,
  EssayVersionRecord,
  NewVersion,
} from '../interfaces/essay.repository';

const reviewSchema = z.object({
  summary: z.string(),
  criteria: z.array(
    z.object({
      key: z.enum([
        'gramatica',
        'coesao',
        'coerencia',
        'tese',
        'evidencias',
        'perspectivas',
        'storytelling',
      ]),
      level: z.enum(['forte', 'em_desenvolvimento', 'atencao']),
      observations: z.array(
        z.object({ quote: z.string(), comment: z.string(), question: z.string() }),
      ),
    }),
  ),
  structure: z.array(
    z.object({
      move: z.enum(['gancho', 'conflito', 'acao', 'virada']),
      present: z.boolean(),
      quote: z.string().nullable(),
    }),
  ),
  nextSteps: z.array(z.string()),
});

interface VersionRow {
  id: string;
  essayId: string;
  number: number;
  text: string;
  wordCount: number;
  review: unknown;
  modelId: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
}

function toVersion(row: VersionRow): EssayVersionRecord {
  const parsed = row.review === null ? null : reviewSchema.safeParse(row.review);
  return { ...row, review: parsed?.success ? parsed.data : null };
}

@Injectable()
export class PrismaEssayRepository implements EssayRepository {
  async create(tx: Tx, essay: EssayRecord): Promise<void> {
    await tx.essay.create({ data: essay });
  }

  findOwned(tx: Tx, userId: string, essayId: string): Promise<EssayRecord | null> {
    return tx.essay.findFirst({ where: { id: essayId, userId } });
  }

  async listByUser(tx: Tx, userId: string): Promise<EssaySummaryRecord[]> {
    const rows = await tx.essay.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { versions: true } },
        versions: { orderBy: { number: 'desc' }, take: 1, select: { wordCount: true } },
      },
    });
    return rows.map(({ _count, versions, ...essay }) => ({
      ...essay,
      versionCount: _count.versions,
      lastWordCount: versions[0]?.wordCount ?? null,
    }));
  }

  async versions(tx: Tx, essayId: string): Promise<EssayVersionRecord[]> {
    const rows = await tx.essayVersion.findMany({ where: { essayId }, orderBy: { number: 'asc' } });
    return rows.map(toVersion);
  }

  async addVersion(tx: Tx, version: NewVersion): Promise<EssayVersionRecord> {
    const last = await tx.essayVersion.findFirst({
      where: { essayId: version.essayId },
      orderBy: { number: 'desc' },
      select: { number: true },
    });
    const row = await tx.essayVersion.create({
      data: { ...version, number: (last?.number ?? 0) + 1 },
    });
    await tx.essay.update({
      where: { id: version.essayId },
      data: { updatedAt: version.createdAt },
    });
    return toVersion(row);
  }

  async saveReview(
    tx: Tx,
    versionId: string,
    review: EssayReview,
    modelId: string,
    at: Date,
  ): Promise<void> {
    await tx.essayVersion.update({
      where: { id: versionId },
      data: { review: JSON.parse(JSON.stringify(review)) as object, modelId, reviewedAt: at },
    });
  }

  reviewsSince(tx: Tx, userId: string, since: Date): Promise<number> {
    return tx.essayVersion.count({
      where: { reviewedAt: { gte: since }, essay: { userId } },
    });
  }
}
