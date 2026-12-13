import { Inject, Injectable } from '@nestjs/common';
import {
  CONTENT_REPOSITORY,
  type CareerOutline,
  type ContentRepository,
  type TaskOutline,
} from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { CareersResponse, OnboardingCareer, TaskPreview } from '../dtos/onboarding.dto';

function preview(task: TaskOutline): TaskPreview {
  return { id: task.id, title: task.title, minutes: task.minutes, xp: task.xp };
}

function toOnboardingCareer(career: CareerOutline): OnboardingCareer {
  const firstTask = career.stages[0]?.tasks[0];
  return {
    id: career.id,
    name: career.name,
    published: career.published,
    summary: career.summary,
    dayToDay: career.dayToDay,
    totalStages: career.totalStages,
    stages: career.published
      ? career.stages.map((stage) => ({
          index: stage.index,
          title: stage.title,
          tasks: stage.tasks.map(preview),
        }))
      : [],
    firstTask: career.published && firstTask ? preview(firstTask) : null,
  };
}

@Injectable()
export class ListOnboardingCareersUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  execute(): Promise<CareersResponse> {
    return this.database.transaction(async (tx) => ({
      careers: (await this.content.listCareers(tx)).map(toOnboardingCareer),
    }));
  }
}
