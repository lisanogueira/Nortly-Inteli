import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { StaffInvites } from '../../staff';
import { inviteView } from '../domain/team-views';
import { inviteViewSchema, type InviteCreateBody, type InviteView } from '../dtos/admin-team.dto';
import type { StaffActor } from '../staff-actor';

export interface CreateInviteCommand {
  body: InviteCreateBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class CreateInviteUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(StaffInvites) private readonly invites: Pick<StaffInvites, 'create'>,
  ) {}

  execute(command: CreateInviteCommand): Promise<InviteView> {
    const { body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: 'POST /admin/team/invites',
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const invite = await this.invites.create(
            tx,
            { email: body.email, role: body.role, createdBy: actor.id },
            at,
          );
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'team.invite_created',
            targetType: 'invite',
            targetId: invite.id,
            after: {
              email: invite.email,
              role: invite.role,
              expiresAt: invite.expiresAt.toISOString(),
            },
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
