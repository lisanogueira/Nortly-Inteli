import { FakePlanTierReader } from '../../../test/fakes/plan-tier-reader';
import { FakeStudyActivityRepository } from '../../../test/fakes/study-activity-repository';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { FakeWeeklyXpRepository } from '../../../test/fakes/weekly-xp-repository';
import { FakeXpEventRepository } from '../../../test/fakes/xp-event-repository';
import { profileKit } from '../../../test/profile-setup';
import { addRoom, roomsKit } from '../../../test/rooms-setup';
import { trailKit } from '../../../test/trail-setup';
import { StudyDays, XpLedger } from '../../progress';
import { RankingBoard } from '../../ranking';
import { GetShellSummaryUseCase } from './get-shell-summary.use-case';

async function setup(
  rows = [
    { userId: 'a', nickname: 'Ada', xp: 300, listed: true },
    { userId: 'b', nickname: 'Bia', xp: 200, listed: true },
    { userId: 'c', nickname: 'Caio', xp: 150, listed: true },
    { userId: 'd', nickname: 'Duda', xp: 120, listed: true },
    { userId: 'u1', nickname: 'Ana', xp: 100, listed: true },
  ],
) {
  const kit = trailKit();
  const users = new FakeUserRepository([
    {
      id: 'u1',
      name: 'Ana',
      email: 'ana@nortly.dev',
      phone: null,
      passwordHash: null,
      provider: 'email',
      role: 'user',
      onboardingCompletedAt: new Date(),
    },
  ]);
  const planTiers = new FakePlanTierReader();
  const events = new FakeXpEventRepository();
  const activities = new FakeStudyActivityRepository();
  const ledger = new XpLedger(events);
  const social = roomsKit();
  const profile = profileKit();
  const useCase = new GetShellSummaryUseCase(
    kit.database,
    kit.clock,
    users,
    planTiers,
    profile.avatars,
    ledger,
    new StudyDays(activities, ledger),
    kit.trails,
    new RankingBoard(new FakeWeeklyXpRepository(rows)),
    social.facts,
    social.notifier,
  );
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', kit.clock.now()),
  );
  return { ...kit, profile, activities, events, planTiers, useCase, social };
}

it('describes a fresh user', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    user: { name: 'Ana', avatarUrl: null },
    career: { id: 'eixo-prova', name: 'Back-end' },
    streak: { current: 0, record: 0, atRisk: false },
    xp: { total: 0, weekly: 0, level: 1, progressPercent: 0, toNextLevel: 100 },
    nextTask: { id: 'be-t1', headline: 'Headline be-t1', minutes: 6, xp: 30 },
    studyRoom: null,
    plan: { tier: 'free', aiMonthlyLimit: 1 },
    unreadNotifications: 0,
  });
});

it('flags the streak at risk when today is not counted yet', async () => {
  const { activities, useCase } = await setup();
  activities.addDays('u1', ['2026-10-17', '2026-10-18', '2026-10-19', '2026-10-20']);
  expect((await useCase.execute('u1')).streak).toEqual({ current: 4, record: 4, atRisk: true });
});

it('does not flag the streak when today already counted', async () => {
  const { activities, useCase } = await setup();
  activities.addDays('u1', ['2026-10-20', '2026-10-21']);
  expect((await useCase.execute('u1')).streak.atRisk).toBe(false);
});

it('does not flag a broken streak', async () => {
  const { activities, useCase } = await setup();
  activities.addDays('u1', ['2026-10-10', '2026-10-11']);
  expect((await useCase.execute('u1')).streak).toEqual({ current: 0, record: 2, atRisk: false });
});

it('shows three rivals without the user and the user position apart', async () => {
  const { useCase } = await setup();
  const { ranking } = await useCase.execute('u1');
  expect(ranking.top.map((entry) => entry.nickname)).toEqual(['Ada', 'Bia', 'Caio']);
  expect(ranking.top.every((entry) => !('isMe' in entry))).toBe(true);
  expect(ranking.me).toEqual({ position: 5, nickname: 'Ana', xp: 100 });
});

it('keeps the user out of the top three even when leading', async () => {
  const { useCase } = await setup([
    { userId: 'u1', nickname: 'Ana', xp: 500, listed: true },
    { userId: 'a', nickname: 'Ada', xp: 300, listed: true },
  ]);
  const { ranking } = await useCase.execute('u1');
  expect(ranking.top.map((entry) => entry.nickname)).toEqual(['Ada']);
  expect(ranking.me.position).toBe(1);
});

it('raises the ai limit for the paid plan', async () => {
  const { planTiers, useCase } = await setup();
  planTiers.tier = 'paid';
  expect((await useCase.execute('u1')).plan).toEqual({ tier: 'paid', aiMonthlyLimit: 10 });
});

it('requires onboarding and a known user', async () => {
  const kit = trailKit();
  const ledger = new XpLedger(new FakeXpEventRepository());
  const social = roomsKit();
  const useCase = new GetShellSummaryUseCase(
    kit.database,
    kit.clock,
    new FakeUserRepository(),
    new FakePlanTierReader(),
    profileKit().avatars,
    ledger,
    new StudyDays(new FakeStudyActivityRepository(), ledger),
    kit.trails,
    new RankingBoard(new FakeWeeklyXpRepository()),
    social.facts,
    social.notifier,
  );
  await expect(useCase.execute('gone')).rejects.toMatchObject({ status: 401 });
});

it('shows the live study room and the unread notifications', async () => {
  const { useCase, social } = await setup();
  social.addPerson('p1', 'P1');
  await addRoom(social, 'live', 'p1', -60);
  await social.presences.enter(null, {
    userId: 'p1',
    roomId: 'live',
    joinedAt: social.clock.now(),
  });
  for (const key of ['a', 'b']) {
    await social.notifications.notifications.insertIfAbsent(null, {
      id: key,
      userId: 'u1',
      actorId: null,
      kind: 'community',
      title: key,
      body: key,
      dedupeKey: key,
      createdAt: social.clock.now(),
    });
  }
  const summary = await useCase.execute('u1');
  expect(summary.studyRoom).toEqual({ id: 'live', name: 'live', time: '11h00', participants: 1 });
  expect(summary.unreadNotifications).toBe(2);
});

it('shows the own avatar url', async () => {
  const { useCase, profile } = await setup();
  await profile.profileRepository.saveAvatarKey(null, 'u1', 'avatars/u1/1.jpg');
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    user: { avatarUrl: 'https://files.nortly.test/avatars/u1/1.jpg' },
  });
});
