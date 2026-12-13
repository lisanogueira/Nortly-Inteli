import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { CATALOG_ADMIN_REPOSITORY, type CatalogAdminRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DecisionActor } from '../../mentorship';
import { careerAdminItemView } from '../domain/catalog-views';
import { careerAdminItemSchema, type CareerAdminItem } from '../dtos/admin-catalog.dto';

export interface RepublishCareerCommand {
  careerId: string;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class RepublishCareerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CATALOG_ADMIN_REPOSITORY) private readonly catalog: CatalogAdminRepository,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  execute(command: RepublishCareerCommand): Promise<CareerAdminItem> {
    const { careerId, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/catalog/careers/${careerId}/republish`,
          payloadHash: idempotencyPayloadHash({}),
        },
        async () => {
          const current = await this.catalog.findCareer(tx, careerId);
          if (!current) throw new NotFoundError('Career not found', 'career_not_found');
          if (current.currentRevision === null) {
            throw new ConflictError(
              'no_current_revision',
              'Publish a draft before making the career available',
            );
          }
          if (!(await this.catalog.setPublished(tx, careerId, true))) {
            throw new ConflictError('already_published', 'The career is already published');
          }
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'catalog.republished',
            targetType: 'career',
            targetId: careerId,
            reason: null,
            before: { published: false },
            after: { published: true, revisionId: current.currentRevision.id },
            requestId: actor.requestId,
            at: this.clock.now(),
          });
          const career = await this.catalog.findCareer(tx, careerId);
          if (!career) throw new Error('career not found after republish');
          return careerAdminItemView(career);
        },
        careerAdminItemSchema,
      ),
    );
  }
}
