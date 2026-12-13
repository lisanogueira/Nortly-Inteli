import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { GlobalNotices } from '../../settings';
import { noticeView } from '../domain/settings-views';
import {
  noticeViewSchema,
  type NoticeCreateBody,
  type NoticeView,
} from '../dtos/admin-settings.dto';
import type { StaffActor } from '../staff-actor';

export interface CreateNoticeCommand {
  body: NoticeCreateBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class CreateNoticeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(GlobalNotices) private readonly notices: Pick<GlobalNotices, 'create'>,
  ) {}

  execute(command: CreateNoticeCommand): Promise<NoticeView> {
    const { body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: 'POST /admin/settings/notices',
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const notice = await this.notices.create(tx, { ...body, actorId: actor.id }, at);
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'settings.notice_created',
            targetType: 'notice',
            targetId: notice.id,
            after: { status: notice.status, version: notice.version },
            requestId: actor.requestId,
            at,
          });
          return noticeView(notice);
        },
        noticeViewSchema,
      ),
    );
  }
}
