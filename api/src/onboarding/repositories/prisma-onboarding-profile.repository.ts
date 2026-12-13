import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  OnboardingProfileRecord,
  OnboardingProfileRepository,
} from '../interfaces/onboarding-profile.repository';

@Injectable()
export class PrismaOnboardingProfileRepository implements OnboardingProfileRepository {
  async create(tx: Tx, profile: OnboardingProfileRecord): Promise<void> {
    await tx.onboardingProfile.create({
      data: {
        ...profile,
        discoveryAnswers: profile.discoveryAnswers.map((answer) => ({
          questionId: answer.questionId,
          optionId: answer.optionId,
        })),
      },
    });
  }
}
