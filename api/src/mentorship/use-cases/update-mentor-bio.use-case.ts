import { Inject, Injectable } from '@nestjs/common';
import { ForbiddenError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import type { MentorBioBody, MentorshipState } from '../dtos/mentorship.dto';
import {
  MENTORSHIP_REPOSITORY,
  type MentorshipRepository,
} from '../interfaces/mentorship.repository';
import { MentorshipStates } from '../mentorship-states';

@Injectable()
export class UpdateMentorBioUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(MENTORSHIP_REPOSITORY)
    private readonly mentorships: Pick<MentorshipRepository, 'find' | 'setBio'>,
    @Inject(MentorshipStates) private readonly states: Pick<MentorshipStates, 'of'>,
  ) {}

  execute(userId: string, input: MentorBioBody): Promise<MentorshipState> {
    return this.database.transaction(async (tx) => {
      const record = await this.mentorships.find(tx, userId);
      if (record?.status !== 'verified') {
        throw new ForbiddenError('not_a_mentor', 'Only verified mentors can edit the bio');
      }
      await this.mentorships.setBio(tx, userId, input.bio);
      return this.states.of(tx, userId);
    });
  }
}
