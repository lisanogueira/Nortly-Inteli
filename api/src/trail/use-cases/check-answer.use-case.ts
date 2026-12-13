import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnprocessableError } from '../../common/app-error';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { AnswerCheck, QuizAnswer } from '../dtos/task.dto';
import { requireOpenTask } from '../task-access';
import { Trails } from '../trails';

@Injectable()
export class CheckAnswerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  execute(userId: string, taskId: string, answer: QuizAnswer): Promise<AnswerCheck> {
    return this.database.transaction(async (tx) => {
      const { state } = await this.trails.require(tx, userId);
      requireOpenTask(state, taskId);
      const task = await this.content.findTask(tx, taskId);
      if (!task) throw new NotFoundError('Task not found', 'task_not_found');
      const question = task.questions.find((candidate) => candidate.id === answer.questionId);
      if (!question) throw new UnprocessableError('question_not_found', 'Question not found');
      if (!question.options.some((option) => option.id === answer.optionId)) {
        throw new UnprocessableError('option_not_found', 'Option not found');
      }
      return {
        correct: question.correctOptionId === answer.optionId,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation,
      };
    });
  }
}
