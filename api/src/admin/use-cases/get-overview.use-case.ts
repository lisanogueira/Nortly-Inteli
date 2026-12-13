import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import { UserDirectory } from '../../auth';
import { CLOCK, type Clock } from '../../common/clock';
import type { StaffRole } from '../../common/staff-principal';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import { MentorshipReviews, MentorTrailReviews } from '../../mentorship';
import { ModerationCases } from '../../moderation';
import { StudyDays } from '../../progress';
import { STAFF_MEMBER_REPOSITORY, type StaffMemberRepository } from '../../staff';
import {
  activityView,
  decisionActions,
  metricDefinitions,
  metricView,
  queueFromDeadlines,
  queueView,
  reviewerActivityPrefixes,
  type MetricViewModel,
} from '../domain/overview-views';
import type { Overview } from '../dtos/admin-overview.dto';

const activityLimit = 10;
const millisecondsPerDay = 86_400_000;
const metricsWindowDays = 7;

@Injectable()
export class GetOverviewUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorshipReviews)
    private readonly mentorships: Pick<MentorshipReviews, 'pendingDeadlines'>,
    @Inject(MentorTrailReviews) private readonly trails: Pick<MentorTrailReviews, 'inReviewCount'>,
    @Inject(ModerationCases) private readonly cases: Pick<ModerationCases, 'openQueue'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'list' | 'count'>,
    @Inject(UserDirectory) private readonly users: Pick<UserDirectory, 'countCreated'>,
    @Inject(StudyDays) private readonly studyDays: Pick<StudyDays, 'activeLearners'>,
    @Inject(STAFF_MEMBER_REPOSITORY)
    private readonly members: Pick<StaffMemberRepository, 'findByIds'>,
  ) {}

  execute(role: StaffRole): Promise<Overview> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => ({
      generatedAt: at.toISOString(),
      queues: await this.queues(tx, at),
      metrics: role === 'founder' ? await this.metrics(tx, at) : [],
      activity: await this.activity(tx, role),
    }));
  }

  private async queues(tx: Tx, at: Date): Promise<Overview['queues']> {
    const deadlines = await this.mentorships.pendingDeadlines(tx);
    const trailCount = await this.trails.inReviewCount(tx);
    const cases = await this.cases.openQueue(tx, at);
    return [
      queueView('mentorships', queueFromDeadlines(deadlines, at)),
      queueView('mentor_trails', { count: trailCount, overdue: 0, oldestDueAt: null }),
      queueView('cases', cases),
    ];
  }

  private async metrics(tx: Tx, at: Date): Promise<MetricViewModel[]> {
    const period = {
      from: new Date(at.getTime() - metricsWindowDays * millisecondsPerDay),
      to: at,
    };
    const decisions = await this.audit.count(tx, {
      actions: decisionActions,
      from: period.from,
      to: period.to,
    });
    const signups = await this.users.countCreated(tx, period.from, period.to);
    const learners = await this.studyDays.activeLearners(tx, period.from, period.to);
    const defs = metricDefinitions;
    return [
      metricView(
        'decisions_7d',
        defs.decisions_7d.label,
        defs.decisions_7d.definition,
        decisions,
        period,
      ),
      metricView('signups_7d', defs.signups_7d.label, defs.signups_7d.definition, signups, period),
      metricView(
        'active_learners_7d',
        defs.active_learners_7d.label,
        defs.active_learners_7d.definition,
        learners,
        period,
      ),
    ];
  }

  private async activity(tx: Tx, role: StaffRole): Promise<Overview['activity']> {
    const filter = role === 'founder' ? {} : { actionPrefixes: reviewerActivityPrefixes };
    const { items } = await this.audit.list(tx, filter, { cursor: null, limit: activityLimit });
    const actorIds = [...new Set(items.flatMap((event) => (event.actorId ? [event.actorId] : [])))];
    const members = await this.members.findByIds(tx, actorIds);
    const names = new Map(members.map((member) => [member.id, member.name]));
    return items.map((event) => activityView(event, names));
  }
}
