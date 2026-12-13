export interface ScheduledJob {
  name: string;
  cron: string;
  run: () => Promise<unknown>;
}

export interface JobScheduler {
  start(jobs: readonly ScheduledJob[]): void;
  stop(): void;
}

export const JOB_SCHEDULER = Symbol('JOB_SCHEDULER');
