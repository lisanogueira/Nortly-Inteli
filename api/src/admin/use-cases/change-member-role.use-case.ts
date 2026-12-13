import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { StaffDirectory } from '../../staff';
import { memberView } from '../domain/team-views';
import { memberViewSchema, type MemberRoleBody, type MemberView } from '../dtos/admin-team.dto';
import type { StaffActor } from '../staff-actor';

export interface ChangeMemberRoleCommand {
  memberId: string;
  body: MemberRoleBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class ChangeMemberRoleUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(StaffDirectory) private readonly directory: Pick<StaffDirectory, 'changeRole'>,
  ) {}

  execute(command: ChangeMemberRoleCommand): Promise<MemberView> {
    const { memberId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `PUT /admin/team/members/${memberId}/role`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { before, after } = await this.directory.changeRole(tx, {
            memberId,
            role: body.role,
            expectedVersion: body.version,
            actorId: actor.id,
          });
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'team.member_role_changed',
            targetType: 'staff_member',
            targetId: memberId,
            before: { role: before.role, version: before.version },
            after: { role: after.role, version: after.version },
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
