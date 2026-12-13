import { Module } from '@nestjs/common';
import { AuditModule } from '../audit';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { ContentModule } from '../content';
import { NotificationsModule } from '../notifications';
import { ProfileModule } from '../profile';
import { MentorBioController } from './controllers/mentor-bio.controller';
import { MentorshipController } from './controllers/mentorship.controller';
import { MENTOR_TRAIL_DECISION_REPOSITORY } from './interfaces/mentor-trail-decision.repository';
import { MENTOR_TRAIL_REPOSITORY } from './interfaces/mentor-trail.repository';
import { MENTORSHIP_DECISION_REPOSITORY } from './interfaces/mentorship-decision.repository';
import { MENTORSHIP_REPOSITORY } from './interfaces/mentorship.repository';
import { MentorTrailDecisions } from './mentor-trail-decisions';
import { MentorTrailReviews } from './mentor-trail-reviews';
import { Mentors } from './mentors';
import { MentorshipDecisions } from './mentorship-decisions';
import { MentorshipReviews } from './mentorship-reviews';
import { MentorshipStates } from './mentorship-states';
import { PrismaMentorTrailDecisionRepository } from './repositories/prisma-mentor-trail-decision.repository';
import { PrismaMentorTrailRepository } from './repositories/prisma-mentor-trail.repository';
import { PrismaMentorshipDecisionRepository } from './repositories/prisma-mentorship-decision.repository';
import { PrismaMentorshipRepository } from './repositories/prisma-mentorship.repository';
import { ApplyMentorshipUseCase } from './use-cases/apply-mentorship.use-case';
import { ConnectLinkedinUseCase } from './use-cases/connect-linkedin.use-case';
import { GetMentorTrailUseCase } from './use-cases/get-mentor-trail.use-case';
import { GetMentorshipUseCase } from './use-cases/get-mentorship.use-case';
import { SubmitMentorTrailUseCase } from './use-cases/submit-mentor-trail.use-case';
import { UpdateMentorBioUseCase } from './use-cases/update-mentor-bio.use-case';

@Module({
  imports: [AuthModule, ProfileModule, ContentModule, AuditModule, NotificationsModule],
  controllers: [MentorshipController, MentorBioController],
  providers: [
    { provide: MENTORSHIP_REPOSITORY, useClass: PrismaMentorshipRepository },
    { provide: MENTOR_TRAIL_REPOSITORY, useClass: PrismaMentorTrailRepository },
    { provide: MENTORSHIP_DECISION_REPOSITORY, useClass: PrismaMentorshipDecisionRepository },
    { provide: MENTOR_TRAIL_DECISION_REPOSITORY, useClass: PrismaMentorTrailDecisionRepository },
    { provide: CLOCK, useValue: systemClock },
    Mentors,
    MentorshipDecisions,
    MentorTrailDecisions,
    MentorTrailReviews,
    MentorshipReviews,
    MentorshipStates,
    GetMentorshipUseCase,
    ConnectLinkedinUseCase,
    ApplyMentorshipUseCase,
    GetMentorTrailUseCase,
    SubmitMentorTrailUseCase,
    UpdateMentorBioUseCase,
  ],
  exports: [
    Mentors,
    MentorshipDecisions,
    MentorTrailDecisions,
    MentorTrailReviews,
    MentorshipReviews,
    ApplyMentorshipUseCase,
    SubmitMentorTrailUseCase,
    MENTORSHIP_REPOSITORY,
  ],
})
export class MentorshipModule {}
