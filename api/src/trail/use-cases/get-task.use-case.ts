import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { passingScoreFor } from '../domain/quiz';
import type { TaskDetail } from '../dtos/task.dto';
import { requireOpenTask } from '../task-access';
import { Trails } from '../trails';

@Injectable()
export class GetTaskUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  execute(userId: string, taskId: string): Promise<TaskDetail> {
    return this.database.transaction(async (tx) => {
      const { career, state } = await this.trails.require(tx, userId);
      const entry = requireOpenTask(state, taskId);
      const task = await this.content.findTask(tx, taskId);
      if (!task) throw new NotFoundError('Task not found', 'task_not_found');
      return {
        id: task.id,
        title: task.title,
        topic: task.topic,
        careerName: career.name,
        position: task.position,
        xp: task.xp,
        minutes: task.minutes,
        readingMinutes: task.readingMinutes,
        reading: task.reading,
        mentorName: task.mentorName,
        status: entry.status,
        passingScore: passingScoreFor(task.questions.length),
        questions: task.questions.map((question) => ({
          id: question.id,
          prompt: question.prompt,
          options: question.options,
        })),
      };
    });
  }
}
