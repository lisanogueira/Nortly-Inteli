import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { StaffInvites } from '../../staff';
import { inviteView } from '../domain/team-views';
import { inviteViewSchema, type InviteView } from '../dtos/admin-team.dto';
import type { StaffActor } from '../staff-actor';

export interface RevokeInviteCommand {
  inviteId: string;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class RevokeInviteUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(StaffInvites) private readonly invites: Pick<StaffInvites, 'revoke'>,
  ) {}

  execute(command: RevokeInviteCommand): Promise<InviteView> {
    const { inviteId, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/team/invites/${inviteId}/revoke`,
          payloadHash: idempotencyPayloadHash({}),
        },
        async () => {
          const at = this.clock.now();
          const invite = await this.invites.revoke(tx, inviteId, at);
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'team.invite_revoked',
            targetType: 'invite',
            targetId: invite.id,
            after: { status: invite.status },
            requestId: actor.requestId,
            at,
          });
          return inviteView(invite);
        },
        inviteViewSchema,
      ),
    );
  }
}
