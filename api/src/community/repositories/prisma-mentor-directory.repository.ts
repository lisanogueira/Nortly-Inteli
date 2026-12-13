import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  MentorDirectoryRepository,
  MentorStats,
} from '../interfaces/mentor-directory.repository';

@Injectable()
export class PrismaMentorDirectoryRepository implements MentorDirectoryRepository {
  async statsOf(tx: Tx, mentorIds: readonly string[]): Promise<Map<string, MentorStats>> {
    const careers = await tx.career.findMany({ select: { currentRevisionId: true } });
    const currentRevisionIds = careers.flatMap((career) =>
      career.currentRevisionId === null ? [] : [career.currentRevisionId],
    );
    const rows = await tx.stageRecommendation.findMany({
      where: {
        mentorId: { in: [...mentorIds] },
        hiddenAt: null,
        stage: { revisionId: { in: currentRevisionIds } },
      },
      orderBy: { stage: { index: 'asc' } },
      include: {
        stage: { select: { index: true, career: { select: { name: true, position: true } } } },
        _count: { select: { feedback: { where: { helped: true } } } },
      },
    });
    const stats = new Map<string, MentorStats>();
    for (const row of rows) {
      const current = stats.get(row.mentorId) ?? { helpedCount: 0, recommendations: [] };
      current.helpedCount += row._count.feedback;
      current.recommendations.push({
        title: row.materialTitle,
        stage: `${row.stage.career.name} · Etapa ${String(row.stage.index)}`,
      });
      stats.set(row.mentorId, current);
    }
    return stats;
  }
}
