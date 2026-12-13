import {
  Inject,
  Injectable,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { PurgeClosedAccountsUseCase } from '../account';
import { PurgeAuditUseCase, PurgeIdempotencyUseCase } from '../audit';
import { PurgeRefreshTokensUseCase } from '../auth';
import { RenewSubscriptionsUseCase } from '../billing';
import { CLOCK, type Clock } from '../common/clock';
import { ENV, type Env } from '../config/env';
import { DeliverMailOutboxUseCase } from '../mail';
import { PurgeEvidenceUseCase } from '../moderation';
import { SendDailyRemindersUseCase, WarnStreakRiskUseCase } from '../notifications';
import { NotifyStartingRoomsUseCase } from '../rooms';
import { PurgeStaffSessionsUseCase } from '../staff';
import { JOB_SCHEDULER, type JobScheduler, type ScheduledJob } from './interfaces/job-scheduler';

interface Routine {
  execute(at: Date): Promise<unknown>;
}

@Injectable()
export class ScheduledJobs implements OnApplicationBootstrap, OnApplicationShutdown {
  constructor(
    @Inject(ENV) private readonly env: Pick<Env, 'JOBS_ENABLED'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOB_SCHEDULER) private readonly scheduler: JobScheduler,
    @Inject(PinoLogger) private readonly logger: Pick<PinoLogger, 'info' | 'warn'>,
    @Inject(RenewSubscriptionsUseCase) private readonly renewals: Routine,
    @Inject(SendDailyRemindersUseCase) private readonly dailyReminders: Routine,
    @Inject(WarnStreakRiskUseCase) private readonly streakRisk: Routine,
    @Inject(NotifyStartingRoomsUseCase) private readonly startingRooms: Routine,
    @Inject(PurgeClosedAccountsUseCase) private readonly purge: Routine,
    @Inject(DeliverMailOutboxUseCase) private readonly mailOutbox: Routine,
    @Inject(PurgeStaffSessionsUseCase) private readonly staffSessions: Routine,
    @Inject(PurgeIdempotencyUseCase) private readonly idempotency: Routine,
    @Inject(PurgeEvidenceUseCase) private readonly evidence: Routine,
    @Inject(PurgeAuditUseCase) private readonly auditRetention: Routine,
    @Inject(PurgeRefreshTokensUseCase) private readonly refreshTokens: Routine,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.env.JOBS_ENABLED) return;
    this.scheduler.start([
      this.job('subscription-renewal', '*/5 * * * *', this.renewals),
      this.job('daily-reminder', '* * * * *', this.dailyReminders),
      this.job('streak-risk', '30-40 21 * * *', this.streakRisk),
      this.job('room-starting', '* * * * *', this.startingRooms),
      this.job('account-purge', '15 3 * * *', this.purge),
      this.job('mail-outbox', '* * * * *', this.mailOutbox),
      this.job('admin-housekeeping', '20 3 * * *', this.adminHousekeeping()),
      this.job('refresh-token-purge', '30 3 * * *', this.refreshTokens),
      this.job('evidence-purge', '40 3 * * *', this.evidence),
      this.job('audit-retention', '50 3 * * *', this.auditRetention),
    ]);
  }

  onApplicationShutdown(): void {
    this.scheduler.stop();
  }

  private adminHousekeeping(): Routine {
    return {
      execute: async (at) => {
        const [staffSessions, idempotencyRecords] = await Promise.allSettled([
          this.staffSessions.execute(at),
          this.idempotency.execute(at),
        ]);
        if (staffSessions.status === 'rejected') throw staffSessions.reason;
        if (idempotencyRecords.status === 'rejected') throw idempotencyRecords.reason;
        return { staffSessions: staffSessions.value, idempotencyRecords: idempotencyRecords.value };
      },
    };
  }

  private job(name: string, cron: string, routine: Routine): ScheduledJob {
    return {
      name,
      cron,
      run: async () => {
        const startedAt = Date.now();
        try {
          const result = await routine.execute(this.clock.now());
          this.logger.info({
            event: 'job_finished',
            job: name,
            result,
            ms: Date.now() - startedAt,
          });
        } catch (error) {
          this.logger.warn({ event: 'job_failed', job: name, err: error });
        }
      },
    };
  }
}
