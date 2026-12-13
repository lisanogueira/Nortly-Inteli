import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { featureFlagDescriptions, FeatureFlags, type FeatureFlagKey } from '../../settings';
import { flagView } from '../domain/settings-views';
import { flagViewSchema, type FlagBody, type FlagView } from '../dtos/admin-settings.dto';
import type { StaffActor } from '../staff-actor';

export interface SetFlagCommand {
  key: FeatureFlagKey;
  body: FlagBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class SetFlagUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(FeatureFlags) private readonly flags: Pick<FeatureFlags, 'change'>,
  ) {}

  execute(command: SetFlagCommand): Promise<FlagView> {
    const { key, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `PUT /admin/settings/flags/${key}`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { before, after } = await this.flags.change(
            tx,
            key,
            { enabled: body.enabled, expectedVersion: body.version, actorId: actor.id },
            at,
          );
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'settings.flag_changed',
            targetType: 'flag',
            targetId: key,
            reason: body.reason,
            before: { enabled: before.enabled, version: before.version },
            after: { enabled: after.enabled, version: after.version },
            requestId: actor.requestId,
            at,
          });
          return flagView(after, featureFlagDescriptions);
        },
        flagViewSchema,
      ),
    );
  }
}
