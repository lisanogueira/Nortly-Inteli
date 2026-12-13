import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { ProgressController } from './controllers/progress.controller';
import { STUDY_ACTIVITY_REPOSITORY } from './interfaces/study-activity.repository';
import { XP_EVENT_REPOSITORY } from './interfaces/xp-event.repository';
import { PrismaStudyActivityRepository } from './repositories/prisma-study-activity.repository';
import { PrismaXpEventRepository } from './repositories/prisma-xp-event.repository';
import { StudyDays } from './study-days';
import { CompleteTimerUseCase } from './use-cases/complete-timer.use-case';
import { GetProgressUseCase } from './use-cases/get-progress.use-case';
import { XpLedger } from './xp-ledger';

@Module({
  controllers: [ProgressController],
  providers: [
    { provide: XP_EVENT_REPOSITORY, useClass: PrismaXpEventRepository },
    { provide: STUDY_ACTIVITY_REPOSITORY, useClass: PrismaStudyActivityRepository },
    { provide: CLOCK, useValue: systemClock },
    XpLedger,
    StudyDays,
    GetProgressUseCase,
    CompleteTimerUseCase,
  ],
  exports: [XpLedger, StudyDays],
})
export class ProgressModule {}
