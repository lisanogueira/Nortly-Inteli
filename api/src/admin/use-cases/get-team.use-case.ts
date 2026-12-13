import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { StaffDirectory, StaffInvites } from '../../staff';
import { inviteView, memberView } from '../domain/team-views';
import type { Team } from '../dtos/admin-team.dto';

@Injectable()
export class GetTeamUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(StaffDirectory) private readonly directory: Pick<StaffDirectory, 'list'>,
    @Inject(StaffInvites) private readonly invites: Pick<StaffInvites, 'list'>,
  ) {}

  execute(): Promise<Team> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      const members = await this.directory.list(tx);
      const invites = await this.invites.list(tx, at);
      return { members: members.map(memberView), invites: invites.map(inviteView) };
    });
  }
}
