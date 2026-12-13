import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { ContentModule } from '../content';
import { TrailModule } from '../trail';
import { OnboardingController } from './controllers/onboarding.controller';
import { ONBOARDING_PROFILE_REPOSITORY } from './interfaces/onboarding-profile.repository';
import { WAITLIST_REPOSITORY } from './interfaces/waitlist.repository';
import { OnboardingWriter } from './onboarding-writer';
import { PrismaOnboardingProfileRepository } from './repositories/prisma-onboarding-profile.repository';
import { PrismaWaitlistRepository } from './repositories/prisma-waitlist.repository';
import { CompleteOnboardingUseCase } from './use-cases/complete-onboarding.use-case';
import { GetDiscoveryQuestionsUseCase } from './use-cases/get-discovery-questions.use-case';
import { JoinWaitlistUseCase } from './use-cases/join-waitlist.use-case';
import { ListOnboardingCareersUseCase } from './use-cases/list-onboarding-careers.use-case';
import { RegisterUseCase } from './use-cases/register.use-case';
import { SuggestCareersUseCase } from './use-cases/suggest-careers.use-case';

@Module({
  imports: [AuthModule, ContentModule, TrailModule],
  controllers: [OnboardingController],
  providers: [
    { provide: ONBOARDING_PROFILE_REPOSITORY, useClass: PrismaOnboardingProfileRepository },
    { provide: WAITLIST_REPOSITORY, useClass: PrismaWaitlistRepository },
    { provide: CLOCK, useValue: systemClock },
    OnboardingWriter,
    ListOnboardingCareersUseCase,
    GetDiscoveryQuestionsUseCase,
    SuggestCareersUseCase,
    JoinWaitlistUseCase,
    CompleteOnboardingUseCase,
    RegisterUseCase,
  ],
  exports: [OnboardingWriter],
})
export class OnboardingModule {}
