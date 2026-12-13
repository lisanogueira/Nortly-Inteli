import { Inject, Injectable } from '@nestjs/common';
import { PlanUsage } from '../../billing';
import { NotFoundError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { analysisView } from '../domain/resume-analysis-view';
import type { InterviewResultView } from '../dtos/ai-tools.dto';
import {
  INTERVIEW_EVALUATOR,
  type InterviewAnswer,
  type InterviewEvaluator,
} from '../interfaces/interview-evaluator';
import { INTERVIEW_REPOSITORY, type InterviewRepository } from '../interfaces/interview.repository';

function notFound(): NotFoundError {
  return new NotFoundError('Interview not found', 'interview_not_found');
}

function assertValid(answers: InterviewAnswer[], questionIds: string[]): void {
  const seen = new Set<string>();
  const valid =
    answers.length > 0 &&
    answers.every((answer) => {
      const fresh = questionIds.includes(answer.questionId) && !seen.has(answer.questionId);
      seen.add(answer.questionId);
      return fresh;
    });
  if (!valid) throw new UnprocessableError('invalid_answers', 'Invalid interview answers');
}

@Injectable()
export class CompleteInterviewUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(PlanUsage) private readonly planUsage: PlanUsage,
    @Inject(INTERVIEW_EVALUATOR) private readonly evaluator: InterviewEvaluator,
    @Inject(INTERVIEW_REPOSITORY) private readonly interviews: InterviewRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    id: string,
    answers: InterviewAnswer[],
  ): Promise<InterviewResultView> {
    const at = this.clock.now();
    const session = await this.database.transaction(async (tx) => {
      const pending = await this.interviews.findPending(tx, userId, id);
      if (!pending) throw notFound();
      assertValid(answers, pending.questionIds);
      await this.planUsage.ensureAvailable(tx, userId, 'interview', at);
      return pending;
    });
    const result = await this.evaluator.evaluate({ questionIds: session.questionIds, answers });
    await this.database.transaction(async (tx) => {
      await this.planUsage.consume(tx, userId, 'interview', at);
      const completed = await this.interviews.complete(tx, userId, id, { ...result, at });
      if (!completed) throw notFound();
    });
    return analysisView({
      id,
      score: result.score,
      suggestions: result.suggestions,
      createdAt: at,
    });
  }
}
