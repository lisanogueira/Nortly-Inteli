import { Module } from '@nestjs/common';
import { AccountModule } from '../account';
import { AuditModule } from '../audit';
import { AuthModule } from '../auth';
import { BillingModule } from '../billing';
import { CLOCK, systemClock } from '../common/clock';
import { MailModule } from '../mail';
import { ModerationModule } from '../moderation';
import { NotificationsModule } from '../notifications';
import { RoomsModule } from '../rooms';
import { StaffModule } from '../staff';
import { JOB_SCHEDULER } from './interfaces/job-scheduler';
import { ScheduledJobs } from './scheduled-jobs';
import { CronerJobScheduler } from './services/croner-job-scheduler';

@Module({
  imports: [
    AccountModule,
    AuditModule,
    AuthModule,
    BillingModule,
    MailModule,
    ModerationModule,
    NotificationsModule,
    RoomsModule,
    StaffModule,
  ],
  providers: [
    { provide: CLOCK, useValue: systemClock },
    { provide: JOB_SCHEDULER, useClass: CronerJobScheduler },
    ScheduledJobs,
  ],
})
export class JobsModule {}
