import { Inject, Injectable } from '@nestjs/common';
import { ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { Profiles } from '../../profile';
import { retryDate } from '../domain/mentorship-state';
import type { ApplicationBody, MentorshipState } from '../dtos/mentorship.dto';
import {
  MENTORSHIP_REPOSITORY,
  type MentorshipRepository,
} from '../interfaces/mentorship.repository';
import { MentorshipStates } from '../mentorship-states';

@Injectable()
export class ApplyMentorshipUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MENTORSHIP_REPOSITORY) private readonly mentorships: MentorshipRepository,
    @Inject(Profiles) private readonly profiles: Profiles,
    @Inject(MentorshipStates) private readonly states: MentorshipStates,
  ) {}

  execute(userId: string, input: ApplicationBody): Promise<MentorshipState> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const existing = await this.mentorships.find(tx, userId);
      if (existing && existing.status !== 'refused') {
        throw new ConflictError('already_requested', 'A mentorship request already exists');
      }
      const retry = existing && retryDate(existing, productRules.mentorRetryDays);
      if (retry && retry.getTime() > now.getTime()) {
        throw new ConflictError('retry_too_soon', 'A new request is not available yet');
      }
      await this.mentorships.submitApplication(tx, {
        id: newId(),
        userId,
        jobTitle: input.jobTitle,
        reason: input.reason,
        linkedinUrl: input.linkedinUrl,
        submittedAt: now,
      });
      await this.profiles.setConnection(tx, userId, 'linkedin', input.linkedinUrl);
      return this.states.of(tx, userId);
    });
  }
}
