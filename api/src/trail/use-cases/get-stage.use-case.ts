import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { StageDetails } from '../dtos/trail.dto';
import {
  RECOMMENDATION_FEEDBACK_REPOSITORY,
  type RecommendationFeedbackRepository,
} from '../interfaces/recommendation-feedback.repository';
import { Trails } from '../trails';

@Injectable()
export class GetStageUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(RECOMMENDATION_FEEDBACK_REPOSITORY)
    private readonly feedback: RecommendationFeedbackRepository,
  ) {}

  execute(userId: string, stageId: string): Promise<StageDetails> {
    return this.database.transaction(async (tx) => {
      const { career, state } = await this.trails.require(tx, userId);
      const entry = state.stages.find((candidate) => candidate.stage.id === stageId);
      if (!entry) throw new NotFoundError('Stage not found', 'stage_not_found');
      const resources = await this.content.findStageResources(tx, stageId);
      const done = entry.tasks.filter((task) => task.status === 'done');
      const { recommendation } = resources;
      const mine = recommendation ? await this.feedback.find(tx, recommendation.id, userId) : null;
      return {
        id: entry.stage.id,
        index: entry.stage.index,
        title: entry.stage.title,
        careerName: career.name,
        tasksDone: done.length,
        tasksTotal: entry.tasks.length,
        xpSoFar: done.reduce((sum, task) => sum + task.task.xp, 0),
        tasks: entry.tasks.map((task) => ({
          id: task.task.id,
          title: task.task.title,
          xp: task.task.xp,
          minutes: task.task.minutes,
          status: task.status,
        })),
        materials: resources.materials,
        certifications: resources.certifications,
        recommendation: recommendation && {
          mentorName: recommendation.mentorName,
          materialTitle: recommendation.materialTitle,
          quote: recommendation.quote,
          helpedCount: await this.feedback.countHelped(tx, recommendation.id),
          helpedByMe: mine?.helped ?? false,
          reported: mine?.reported ?? false,
        },
      };
    });
  }
}
