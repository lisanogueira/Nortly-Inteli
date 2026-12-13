import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { Partners } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { partnerView } from '../domain/settings-views';
import {
  partnerViewSchema,
  type PartnerCreateBody,
  type PartnerView,
} from '../dtos/admin-settings.dto';
import type { StaffActor } from '../staff-actor';

export interface CreatePartnerCommand {
  body: PartnerCreateBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class CreatePartnerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(Partners) private readonly partners: Pick<Partners, 'create'>,
  ) {}

  execute(command: CreatePartnerCommand): Promise<PartnerView> {
    const { body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: 'POST /admin/settings/partners',
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const partner = await this.partners.create(tx, body, at);
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'settings.partner_created',
            targetType: 'partner',
            targetId: partner.id,
            after: {
              name: partner.name,
              url: partner.url,
              active: partner.active,
              version: partner.version,
            },
            requestId: actor.requestId,
            at,
          });
          return partnerView(partner);
        },
        partnerViewSchema,
      ),
    );
  }
}
