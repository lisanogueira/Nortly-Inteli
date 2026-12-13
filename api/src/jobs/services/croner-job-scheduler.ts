import { Injectable } from '@nestjs/common';
import { Cron } from 'croner';
import type { JobScheduler, ScheduledJob } from '../interfaces/job-scheduler';

@Injectable()
export class CronerJobScheduler implements JobScheduler {
  private crons: Cron[] = [];

  start(jobs: readonly ScheduledJob[]): void {
    this.stop();
    this.crons = jobs.map(
      (job) =>
        new Cron(
          job.cron,
          { timezone: 'America/Sao_Paulo', protect: true, name: job.name },
          async () => {
            await job.run();
          },
        ),
    );
  }

  stop(): void {
    for (const cron of this.crons) cron.stop();
    this.crons = [];
  }

  running(): number {
    return this.crons.filter((cron) => cron.isRunning()).length;
  }
}
