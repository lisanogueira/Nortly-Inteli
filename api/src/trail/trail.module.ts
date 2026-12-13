import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { ContentModule } from '../content';
import { ModerationModule } from '../moderation';
import { ProgressModule } from '../progress';
import { StageController } from './controllers/stage.controller';
import { TaskController } from './controllers/task.controller';
import { TrailController } from './controllers/trail.controller';
import { ENROLLMENT_REPOSITORY } from './interfaces/enrollment.repository';
import { RECOMMENDATION_FEEDBACK_REPOSITORY } from './interfaces/recommendation-feedback.repository';
import { RECOMMENDATION_VISIBILITY_REPOSITORY } from './interfaces/recommendation-visibility.repository';
import { TASK_ATTEMPT_REPOSITORY } from './interfaces/task-attempt.repository';
import { RecommendationModeration } from './recommendation-moderation';
import { PrismaEnrollmentRepository } from './repositories/prisma-enrollment.repository';
import { PrismaRecommendationFeedbackRepository } from './repositories/prisma-recommendation-feedback.repository';
import { PrismaRecommendationVisibilityRepository } from './repositories/prisma-recommendation-visibility.repository';
import { PrismaTaskAttemptRepository } from './repositories/prisma-task-attempt.repository';
import { Trails } from './trails';
import { CheckAnswerUseCase } from './use-cases/check-answer.use-case';
import { CompleteTaskUseCase } from './use-cases/complete-task.use-case';
import { GetStageUseCase } from './use-cases/get-stage.use-case';
import { GetTaskUseCase } from './use-cases/get-task.use-case';
import { GetTrailCompletionUseCase } from './use-cases/get-trail-completion.use-case';
import { GetTrailUseCase } from './use-cases/get-trail.use-case';
import { ListTrailCareersUseCase } from './use-cases/list-trail-careers.use-case';
import { ReportRecommendationUseCase } from './use-cases/report-recommendation.use-case';
import { SetRecommendationHelpedUseCase } from './use-cases/set-recommendation-helped.use-case';
import { SwitchTrailUseCase } from './use-cases/switch-trail.use-case';

@Module({
  imports: [ContentModule, ProgressModule, ModerationModule],
  controllers: [TrailController, StageController, TaskController],
  providers: [
    { provide: ENROLLMENT_REPOSITORY, useClass: PrismaEnrollmentRepository },
    { provide: TASK_ATTEMPT_REPOSITORY, useClass: PrismaTaskAttemptRepository },
    {
      provide: RECOMMENDATION_FEEDBACK_REPOSITORY,
      useClass: PrismaRecommendationFeedbackRepository,
    },
    {
      provide: RECOMMENDATION_VISIBILITY_REPOSITORY,
      useClass: PrismaRecommendationVisibilityRepository,
    },
    { provide: CLOCK, useValue: systemClock },
    Trails,
    RecommendationModeration,
    GetTrailUseCase,
    GetTrailCompletionUseCase,
    ListTrailCareersUseCase,
    SwitchTrailUseCase,
    GetStageUseCase,
    SetRecommendationHelpedUseCase,
    ReportRecommendationUseCase,
    GetTaskUseCase,
    CheckAnswerUseCase,
    CompleteTaskUseCase,
  ],
  exports: [Trails, RecommendationModeration, RECOMMENDATION_FEEDBACK_REPOSITORY],
})
export class TrailModule {}
