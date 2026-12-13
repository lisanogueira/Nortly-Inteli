import { FakeClock } from '../../test/fakes/clock';
import { FakeJobScheduler } from '../../test/fakes/job-scheduler';
import { ScheduledJobs } from './scheduled-jobs';

class FakeLogger {
  readonly infos: unknown[] = [];
  readonly warns: unknown[] = [];

  info(entry: unknown): void {
    this.infos.push(entry);
  }

  warn(entry: unknown): void {
    this.warns.push(entry);
  }
}

class RecordingRoutine {
  readonly calls: Date[] = [];
  failing = false;

  constructor(private readonly result: unknown) {}

  execute(at: Date): Promise<unknown> {
    this.calls.push(at);
    if (this.failing) return Promise.reject(new Error('boom'));
    return Promise.resolve(this.result);
  }
}

function build(enabled: boolean) {
  const scheduler = new FakeJobScheduler();
  const logger = new FakeLogger();
  const clock = new FakeClock(new Date('2026-10-22T12:00:00.000Z'));
  const routines = {
    renew: new RecordingRoutine({ renewed: 1 }),
    daily: new RecordingRoutine(2),
    streak: new RecordingRoutine(3),
    rooms: new RecordingRoutine(4),
    purge: new RecordingRoutine(5),
    mailOutbox: new RecordingRoutine({ sent: 1, failed: 0 }),
    staffSessions: new RecordingRoutine(7),
    idempotency: new RecordingRoutine(8),
    evidence: new RecordingRoutine(9),
    auditRetention: new RecordingRoutine(10),
    refreshTokens: new RecordingRoutine(11),
  };
  const jobs = new ScheduledJobs(
    { JOBS_ENABLED: enabled },
    clock,
    scheduler,
    logger,
    routines.renew,
    routines.daily,
    routines.streak,
    routines.rooms,
    routines.purge,
    routines.mailOutbox,
    routines.staffSessions,
    routines.idempotency,
    routines.evidence,
    routines.auditRetention,
    routines.refreshTokens,
  );
  return { jobs, scheduler, logger, clock, routines };
}

function jobNamed(scheduler: FakeJobScheduler, name: string) {
  const job = scheduler.started.find((candidate) => candidate.name === name);
  if (!job) throw new Error(`job ${name} not registered`);
  return job;
}

it('registers the ten jobs with their cron expressions when enabled', () => {
  const { jobs, scheduler } = build(true);
  jobs.onApplicationBootstrap();
  expect(scheduler.started.map(({ name, cron }) => ({ name, cron }))).toEqual([
    { name: 'subscription-renewal', cron: '*/5 * * * *' },
    { name: 'daily-reminder', cron: '* * * * *' },
    { name: 'streak-risk', cron: '30-40 21 * * *' },
    { name: 'room-starting', cron: '* * * * *' },
    { name: 'account-purge', cron: '15 3 * * *' },
    { name: 'mail-outbox', cron: '* * * * *' },
    { name: 'admin-housekeeping', cron: '20 3 * * *' },
    { name: 'refresh-token-purge', cron: '30 3 * * *' },
    { name: 'evidence-purge', cron: '40 3 * * *' },
    { name: 'audit-retention', cron: '50 3 * * *' },
  ]);
});

it('purges staff sessions and idempotency records in one housekeeping run', async () => {
  const { jobs, scheduler, logger, clock, routines } = build(true);
  jobs.onApplicationBootstrap();
  await jobNamed(scheduler, 'admin-housekeeping').run();
  expect(routines.staffSessions.calls).toEqual([clock.now()]);
  expect(routines.idempotency.calls).toEqual([clock.now()]);
  expect(logger.infos).toMatchObject([
    {
      event: 'job_finished',
      job: 'admin-housekeeping',
      result: { staffSessions: 7, idempotencyRecords: 8 },
    },
  ]);
});

it('still purges idempotency records when the staff session purge fails', async () => {
  const { jobs, scheduler, logger, routines } = build(true);
  routines.staffSessions.failing = true;
  jobs.onApplicationBootstrap();
  await jobNamed(scheduler, 'admin-housekeeping').run();
  expect(routines.idempotency.calls).toHaveLength(1);
  expect(logger.warns).toMatchObject([{ event: 'job_failed', job: 'admin-housekeeping' }]);
});

it('delivers the mail outbox with the clock time', async () => {
  const { jobs, scheduler, logger, clock, routines } = build(true);
  jobs.onApplicationBootstrap();
  await jobNamed(scheduler, 'mail-outbox').run();
  expect(routines.mailOutbox.calls).toEqual([clock.now()]);
  expect(logger.infos).toMatchObject([
    { event: 'job_finished', job: 'mail-outbox', result: { sent: 1, failed: 0 } },
  ]);
});

it('does not start the scheduler when disabled', () => {
  const { jobs, scheduler } = build(false);
  jobs.onApplicationBootstrap();
  expect(scheduler.startCalls).toBe(0);
});

it('runs each routine with the clock time and logs job_finished', async () => {
  const { jobs, scheduler, logger, clock, routines } = build(true);
  jobs.onApplicationBootstrap();
  await jobNamed(scheduler, 'daily-reminder').run();
  await jobNamed(scheduler, 'account-purge').run();
  expect(routines.daily.calls).toEqual([clock.now()]);
  expect(routines.purge.calls).toEqual([clock.now()]);
  expect(logger.infos).toMatchObject([
    { event: 'job_finished', job: 'daily-reminder', result: 2 },
    { event: 'job_finished', job: 'account-purge', result: 5 },
  ]);
  expect(logger.infos[0]).toHaveProperty('ms');
});

it('swallows a failing routine and logs job_failed', async () => {
  const { jobs, scheduler, logger, routines } = build(true);
  routines.rooms.failing = true;
  jobs.onApplicationBootstrap();
  await expect(jobNamed(scheduler, 'room-starting').run()).resolves.toBeUndefined();
  expect(logger.warns).toMatchObject([{ event: 'job_failed', job: 'room-starting' }]);
  expect(logger.infos).toEqual([]);
});

it('stops the scheduler on shutdown', () => {
  const { jobs, scheduler } = build(true);
  jobs.onApplicationShutdown();
  expect(scheduler.stopCalls).toBe(1);
});

it('purges moderation evidence with the clock time', async () => {
  const { jobs, scheduler, logger, clock, routines } = build(true);
  jobs.onApplicationBootstrap();
  await jobNamed(scheduler, 'evidence-purge').run();
  expect(routines.evidence.calls).toEqual([clock.now()]);
  expect(logger.infos).toMatchObject([{ event: 'job_finished', job: 'evidence-purge', result: 9 }]);
});

it('purges the audit trail with the clock time', async () => {
  const { jobs, scheduler, logger, clock, routines } = build(true);
  jobs.onApplicationBootstrap();
  await jobNamed(scheduler, 'audit-retention').run();
  expect(routines.auditRetention.calls).toEqual([clock.now()]);
  expect(logger.infos).toMatchObject([
    { event: 'job_finished', job: 'audit-retention', result: 10 },
  ]);
});

it('purges expired refresh tokens with the clock time', async () => {
  const { jobs, scheduler, logger, clock, routines } = build(true);
  jobs.onApplicationBootstrap();
  await jobNamed(scheduler, 'refresh-token-purge').run();
  expect(routines.refreshTokens.calls).toEqual([clock.now()]);
  expect(logger.infos).toMatchObject([
    { event: 'job_finished', job: 'refresh-token-purge', result: 11 },
  ]);
});
