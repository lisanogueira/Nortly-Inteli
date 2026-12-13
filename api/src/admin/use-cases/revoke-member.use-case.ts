import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { StaffDirectory } from '../../staff';
import { memberView } from '../domain/team-views';
import { memberViewSchema, type MemberReasonBody, type MemberView } from '../dtos/admin-team.dto';
import type { StaffActor } from '../staff-actor';

export interface RevokeMemberCommand {
  memberId: string;
  body: MemberReasonBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class RevokeMemberUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(StaffDirectory) private readonly directory: Pick<StaffDirectory, 'revoke'>,
  ) {}

  execute(command: RevokeMemberCommand): Promise<MemberView> {
    const { memberId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/team/members/${memberId}/revoke`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { before, after } = await this.directory.revoke(
            tx,
            { memberId, expectedVersion: body.version, actorId: actor.id },
            at,
          );
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'team.member_revoked',
            targetType: 'staff_member',
            targetId: memberId,
            reason: body.reason,
            before: { status: before.status, role: before.role, version: before.version },
            after: { status: after.status, version: after.version },
            requestId: actor.requestId,
            at,
          });
          return memberView(after);
        },
        memberViewSchema,
      ),
    );
  }
}
