import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AccessCache, AccountAccess } from '../../auth';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import {
  adminUserDetailSchema,
  type AdminUserDetail,
  type SuspensionBody,
} from '../dtos/admin-user.dto';
import type { StaffActor } from '../staff-actor';
import { UserDetails } from '../user-details';

export interface SuspendUserCommand {
  userId: string;
  body: SuspensionBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class SuspendUserUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'suspend'>,
    @Inject(UserDetails) private readonly details: Pick<UserDetails, 'load'>,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
  ) {}

  async execute(command: SuspendUserCommand): Promise<AdminUserDetail> {
    const { userId, body, actor } = command;
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/users/${userId}/suspension`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { sanction, version } = await this.access.suspend(
            tx,
            {
              userId,
              reason: body.reason,
              caseId: null,
              actorId: actor.id,
              expectedVersion: body.version,
              days: body.days,
            },
            at,
          );
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'account.suspended',
            targetType: 'account',
            targetId: userId,
            reason: body.reason,
            before: { version: body.version },
            after: {
              status: 'suspended',
              version,
              sanctionId: sanction.id,
              days: body.days,
            },
            requestId: actor.requestId,
            at,
          });
          return this.details.load(tx, userId, at);
        },
        adminUserDetailSchema,
      ),
    );
    this.accessCache.invalidate(userId);
    return detail;
  }
}
