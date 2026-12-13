import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../../auth';
import { UnauthorizedError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import { Profiles } from '../../profile';
import type { MentorshipState } from '../dtos/mentorship.dto';
import { MentorshipStates } from '../mentorship-states';

@Injectable()
export class ConnectLinkedinUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(Profiles) private readonly profiles: Profiles,
    @Inject(MentorshipStates) private readonly states: MentorshipStates,
  ) {}

  execute(userId: string): Promise<MentorshipState> {
    return this.database.transaction(async (tx) => {
      const user = await this.users.findById(tx, userId);
      if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
      await this.profiles.connect(tx, { id: user.id, name: user.name }, 'linkedin');
      return this.states.of(tx, userId);
    });
  }
}
