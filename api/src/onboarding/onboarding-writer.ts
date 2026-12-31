import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRecord, type UserRepository } from '../auth';
import { ConflictError, UnprocessableError } from '../common/app-error';
import { CONTENT_REPOSITORY, type ContentRepository } from '../content';
import type { Tx } from '../database/tx';
import { Trails } from '../trail';
import type { OnboardingAnswers } from './domain/onboarding-answers';
import {
  ONBOARDING_PROFILE_REPOSITORY,
  type OnboardingProfileRepository,
} from './interfaces/onboarding-profile.repository';

export interface OnboardingOutcome {
  user: UserRecord;
  careerId: string;
  firstTaskId: string | null;
}

@Injectable()
export class OnboardingWriter {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(ONBOARDING_PROFILE_REPOSITORY) private readonly profiles: OnboardingProfileRepository,
    @Inject(Trails) private readonly trails: Trails,
  ) {}

  async apply(
    tx: Tx,
    user: UserRecord,
    answers: OnboardingAnswers,
    at: Date,
  ): Promise<OnboardingOutcome> {
    const career = await this.content.findCareer(tx, answers.careerId);
    if (!career?.published || career.revisionId === null) {
      throw new UnprocessableError('career_unavailable', 'Career has no published trail');
    }
    const owner = answers.phone ? await this.users.findByPhone(tx, answers.phone) : null;
    if (owner && owner.id !== user.id) {
      throw new ConflictError('phone_taken', 'Phone number already in use');
    }
    await this.profiles.create(tx, {
      userId: user.id,
      level: answers.level,
      startingPoint: answers.startingPoint,
      knowsGoal: answers.knowsGoal,
      reminderTime: answers.reminderTime,
      discoveryAnswers: answers.discoveryAnswers,
      completedAt: at,
    });
    const updated = await this.users.applyOnboarding(tx, user.id, {
      name: answers.nickname,
      phone: answers.phone,
      completedAt: at,
    });
    await this.trails.enroll(tx, user.id, career.id, at);
    const { state } = await this.trails.require(tx, user.id);
    return { user: updated, careerId: career.id, firstTaskId: state.nextTask?.id ?? null };
  }
}
