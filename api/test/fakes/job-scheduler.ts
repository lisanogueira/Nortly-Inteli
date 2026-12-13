import type { JobScheduler, ScheduledJob } from '../../src/jobs/interfaces/job-scheduler';

export class FakeJobScheduler implements JobScheduler {
  started: readonly ScheduledJob[] = [];
  startCalls = 0;
  stopCalls = 0;

  start(jobs: readonly ScheduledJob[]): void {
    this.startCalls += 1;
    this.started = jobs;
  }

  stop(): void {
    this.stopCalls += 1;
  }
}
