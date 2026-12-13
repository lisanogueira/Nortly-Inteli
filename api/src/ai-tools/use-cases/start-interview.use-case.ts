import { Inject, Injectable } from '@nestjs/common';
import { PlanUsage } from '../../billing';
import { ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { FeatureFlags } from '../../settings';
import { Trails } from '../../trail';
import type { InterviewSessionView } from '../dtos/ai-tools.dto';
import { INTERVIEW_REPOSITORY, type InterviewRepository } from '../interfaces/interview.repository';

@Injectable()
export class StartInterviewUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(FeatureFlags) private readonly flags: Pick<FeatureFlags, 'require'>,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(PlanUsage) private readonly planUsage: PlanUsage,
    @Inject(INTERVIEW_REPOSITORY) private readonly interviews: InterviewRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(userId: string): Promise<InterviewSessionView> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      await this.flags.require(tx, 'interview');
      const { career } = await this.trails.require(tx, userId);
      await this.planUsage.ensureAvailable(tx, userId, 'interview', at);
      const questions = await this.interviews.questionsFor(
        tx,
        career.id,
        productRules.interviewQuestionCount,
      );
      if (questions.length === 0) {
        throw new ConflictError('no_interview_questions', 'No interview questions for this career');
      }
      const id = newId();
      await this.interviews.deletePending(tx, userId);
      await this.interviews.create(tx, {
        id,
        userId,
        questionIds: questions.map((question) => question.id),
        startedAt: at,
      });
      return {
        id,
        questions,
        maxAnswerSeconds: productRules.interviewMaxAnswerSeconds,
        maxMinutes: productRules.interviewMaxMinutes,
      };
    });
  }
}
