import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { StaffInvites } from '../../staff';
import { inviteView } from '../domain/team-views';
import { inviteViewSchema, type InviteView } from '../dtos/admin-team.dto';
import type { StaffActor } from '../staff-actor';

export interface ResendInviteCommand {
  inviteId: string;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class ResendInviteUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(StaffInvites) private readonly invites: Pick<StaffInvites, 'resend'>,
  ) {}

  execute(command: ResendInviteCommand): Promise<InviteView> {
    const { inviteId, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/team/invites/${inviteId}/resend`,
          payloadHash: idempotencyPayloadHash({}),
        },
        async () => {
          const at = this.clock.now();
          const invite = await this.invites.resend(tx, inviteId, at);
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'team.invite_resent',
            targetType: 'invite',
            targetId: invite.id,
            after: { role: invite.role, expiresAt: invite.expiresAt.toISOString() },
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
