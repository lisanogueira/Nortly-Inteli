import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../common/clock';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { Profiles } from '../profile';
import { mentorshipState, type MentorshipStateView } from './domain/mentorship-state';
import {
  MENTORSHIP_DECISION_REPOSITORY,
  type MentorshipDecisionRepository,
} from './interfaces/mentorship-decision.repository';
import {
  MENTORSHIP_REPOSITORY,
  type MentorshipRecord,
  type MentorshipRepository,
} from './interfaces/mentorship.repository';

@Injectable()
export class MentorshipStates {
  constructor(
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MENTORSHIP_REPOSITORY) private readonly mentorships: MentorshipRepository,
    @Inject(Profiles) private readonly profiles: Profiles,
    @Inject(MENTORSHIP_DECISION_REPOSITORY)
    private readonly decisions: Pick<MentorshipDecisionRepository, 'listFor'>,
  ) {}

  async of(tx: Tx, userId: string): Promise<MentorshipStateView> {
    const record = await this.mentorships.find(tx, userId);
    const profile = await this.profiles.find(tx, userId);
    const decisionReason = await this.refusalReason(tx, record);
    return mentorshipState(
      record,
      { linkedinUrl: profile.connections.linkedin, jobTitle: profile.jobTitle },
      this.clock.now(),
      {
        reviewBusinessDays: productRules.mentorReviewBusinessDays,
        retryDays: productRules.mentorRetryDays,
      },
      decisionReason,
    );
  }

  private async refusalReason(tx: Tx, record: MentorshipRecord | null): Promise<string | null> {
    if (record?.status !== 'refused') return null;
    const decisions = await this.decisions.listFor(tx, record.userId);
    const refusal = decisions.find(
      (decision) => decision.decision === 'refused' && decision.resultingVersion === record.version,
    );
    return refusal?.reason ?? null;
  }
}
