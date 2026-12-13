import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import type { MentorshipState } from '../dtos/mentorship.dto';
import { MentorshipStates } from '../mentorship-states';

@Injectable()
export class GetMentorshipUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(MentorshipStates) private readonly states: MentorshipStates,
  ) {}

  execute(userId: string): Promise<MentorshipState> {
    return this.database.transaction((tx) => this.states.of(tx, userId));
  }
}
