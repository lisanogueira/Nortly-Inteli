import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { CATALOG_ADMIN_REPOSITORY, type CatalogAdminRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DecisionActor } from '../../mentorship';
import { careerAdminItemView } from '../domain/catalog-views';
import {
  careerAdminItemSchema,
  type CareerAdminItem,
  type UnpublishBody,
} from '../dtos/admin-catalog.dto';

export interface UnpublishCareerCommand {
  careerId: string;
  body: UnpublishBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class UnpublishCareerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CATALOG_ADMIN_REPOSITORY) private readonly catalog: CatalogAdminRepository,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  execute(command: UnpublishCareerCommand): Promise<CareerAdminItem> {
    const { careerId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/catalog/careers/${careerId}/unpublish`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const current = await this.catalog.findCareer(tx, careerId);
          if (!current) throw new NotFoundError('Career not found', 'career_not_found');
          if (!(await this.catalog.setPublished(tx, careerId, false))) {
            throw new ConflictError('already_unpublished', 'The career is already unpublished');
          }
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'catalog.unpublished',
            targetType: 'career',
            targetId: careerId,
            reason: body.reason,
            before: { published: true },
            after: { published: false },
            requestId: actor.requestId,
            at: this.clock.now(),
          });
          const career = await this.catalog.findCareer(tx, careerId);
          if (!career) throw new Error('career not found after unpublish');
          return careerAdminItemView(career);
        },
        careerAdminItemSchema,
      ),
    );
  }
}
