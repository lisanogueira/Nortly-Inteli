import { Cron } from 'croner';
import { CronerJobScheduler } from './croner-job-scheduler';

const everySecond = (name: string) => ({
  name,
  cron: '* * * * * *',
  run: () => Promise.resolve(),
});

it('creates a running cron per job and stops them all', () => {
  const scheduler = new CronerJobScheduler();
  scheduler.start([everySecond('a'), everySecond('b')]);
  expect(scheduler.running()).toBe(2);
  scheduler.stop();
  expect(scheduler.running()).toBe(0);
});

it('does nothing when stopped before starting', () => {
  const scheduler = new CronerJobScheduler();
  scheduler.stop();
  expect(scheduler.running()).toBe(0);
});

it('stops the previous crons when started twice', () => {
  const stop = vi.spyOn(Cron.prototype, 'stop');
  const scheduler = new CronerJobScheduler();
  scheduler.start([everySecond('a'), everySecond('b')]);
  scheduler.start([everySecond('c')]);
  expect(stop).toHaveBeenCalledTimes(2);
  expect(scheduler.running()).toBe(1);
  scheduler.stop();
});
