import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Trails } from '../../trail';
import { resumeAnalysisView } from '../domain/resume-analysis-view';
import type { LatestResumeAnalysisView } from '../dtos/ai-tools.dto';
import {
  RESUME_ANALYSIS_REPOSITORY,
  type ResumeAnalysisRepository,
} from '../interfaces/resume-analysis.repository';

@Injectable()
export class GetLatestResumeAnalysisUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(RESUME_ANALYSIS_REPOSITORY) private readonly analyses: ResumeAnalysisRepository,
    @Inject(Trails) private readonly trails: Trails,
  ) {}

  execute(userId: string): Promise<LatestResumeAnalysisView> {
    return this.database.transaction(async (tx) => {
      const latest = await this.analyses.latest(tx, userId);
      if (!latest) return { analysis: null };
      const previous =
        latest.careerId === null || latest.withJobDescription === null
          ? null
          : await this.analyses.previousComparable(tx, {
              userId,
              careerId: latest.careerId,
              withJobDescription: latest.withJobDescription,
              before: latest.createdAt,
            });
      const loaded = await this.trails.load(tx, userId);
      const stageIds = new Set(loaded?.state.stages.map(({ stage }) => stage.id));
      const current = {
        ...latest,
        gaps: latest.gaps.map((gap) => ({
          ...gap,
          stageId: gap.stageId !== null && stageIds.has(gap.stageId) ? gap.stageId : null,
        })),
      };
      return { analysis: resumeAnalysisView(current, previous?.score ?? null) };
    });
  }
}
