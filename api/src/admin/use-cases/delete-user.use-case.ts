import { Inject, Injectable } from '@nestjs/common';
import { AccountClosure, type ClosedAccount } from '../../account';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AccessCache, AccountAccess } from '../../auth';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import {
  adminUserDetailSchema,
  type AdminUserDetail,
  type DeletionBody,
} from '../dtos/admin-user.dto';
import type { StaffActor } from '../staff-actor';
import { UserDetails } from '../user-details';

export interface DeleteUserCommand {
  userId: string;
  body: DeletionBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class DeleteUserUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'beginClosure'>,
    @Inject(AccountClosure) private readonly closure: Pick<AccountClosure, 'close' | 'release'>,
    @Inject(UserDetails) private readonly details: Pick<UserDetails, 'load'>,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
  ) {}

  async execute(command: DeleteUserCommand): Promise<AdminUserDetail> {
    const { userId, body, actor } = command;
    const closedAccounts: ClosedAccount[] = [];
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/users/${userId}/deletion`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const version = await this.access.beginClosure(
            tx,
            { userId, expectedVersion: body.version },
            at,
          );
          closedAccounts.push(await this.closure.close(tx, userId, at));
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'account.deleted',
            targetType: 'account',
            targetId: userId,
            reason: body.reason,
            before: { version: body.version },
            after: { status: 'closed', version, purgeWithinDays: productRules.accountPurgeDays },
            requestId: actor.requestId,
            at,
          });
          return this.details.load(tx, userId, at);
        },
        adminUserDetailSchema,
      ),
    );
    this.accessCache.invalidate(userId);
    for (const closed of closedAccounts) await this.closure.release(closed);
    return detail;
  }
}
