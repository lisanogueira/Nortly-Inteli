import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AccessCache, AccountAccess } from '../../auth';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { adminUserDetailSchema, type AdminUserDetail, type BanBody } from '../dtos/admin-user.dto';
import type { StaffActor } from '../staff-actor';
import { UserDetails } from '../user-details';

export interface BanUserCommand {
  userId: string;
  body: BanBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class BanUserUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'ban'>,
    @Inject(UserDetails) private readonly details: Pick<UserDetails, 'load'>,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
  ) {}

  async execute(command: BanUserCommand): Promise<AdminUserDetail> {
    const { userId, body, actor } = command;
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/users/${userId}/ban`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { sanction, version } = await this.access.ban(
            tx,
            {
              userId,
              reason: body.reason,
              caseId: null,
              actorId: actor.id,
              expectedVersion: body.version,
            },
            at,
          );
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'account.banned',
            targetType: 'account',
            targetId: userId,
            reason: body.reason,
            before: { version: body.version },
            after: { status: 'banned', version, sanctionId: sanction.id },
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
