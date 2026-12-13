import { Inject, Injectable } from '@nestjs/common';
import { IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import {
  MentorshipDecisions,
  type ApplicationDecisionInput,
  type DecisionActor,
  type DecisionOutcome,
} from '../../mentorship';
import {
  mentorshipDetailSchema,
  type MentorshipDecisionBody,
  type MentorshipDetail,
} from '../dtos/admin-mentorship.dto';
import { MentorshipDetails } from '../mentorship-details';

export interface MentorshipDecisionCommand {
  userId: string;
  body: MentorshipDecisionBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

function decisionInput(command: MentorshipDecisionCommand): ApplicationDecisionInput {
  const { userId, body, actor } = command;
  if (body.decision === 'verified') {
    return {
      userId,
      actor,
      version: body.version,
      decision: 'verified',
      checklist: body.checklist,
      reason: body.reason ?? null,
    };
  }
  return {
    userId,
    actor,
    version: body.version,
    decision: 'refused',
    checklist: body.checklist ?? null,
    reason: body.reason,
  };
}

@Injectable()
export class DecideMentorshipUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorshipDecisions)
    private readonly decisions: Pick<MentorshipDecisions, 'decideApplication' | 'deliver'>,
    @Inject(MentorshipDetails) private readonly details: Pick<MentorshipDetails, 'load'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  async execute(command: MentorshipDecisionCommand): Promise<MentorshipDetail> {
    const outcomes: DecisionOutcome[] = [];
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: command.actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/mentorships/${command.userId}/decision`,
          payloadHash: idempotencyPayloadHash(command.body),
        },
        async () => {
          const at = this.clock.now();
          outcomes.push(await this.decisions.decideApplication(tx, decisionInput(command), at));
          return this.details.load(tx, command.userId, at);
        },
        mentorshipDetailSchema,
      ),
    );
    for (const outcome of outcomes) await this.decisions.deliver(outcome);
    return detail;
  }
}
