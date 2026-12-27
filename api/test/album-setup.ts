import { AlbumBuilder } from '../src/album/album-builder';
import { StudyDays, XpLedger } from '../src/progress';
import { FakeStickerUnlockRepository } from './fakes/sticker-unlock-repository';
import { FakeStudyActivityRepository } from './fakes/study-activity-repository';
import { FakeUserRepository } from './fakes/user-repository';
import { FakeXpEventRepository } from './fakes/xp-event-repository';
import { trailKit } from './trail-setup';

export function albumKit(onboardingCompletedAt: Date | null = new Date('2026-10-01T00:00:00Z')) {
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
      onboardingCompletedAt,
    },
  ]);
  const unlocks = new FakeStickerUnlockRepository();
  const activities = new FakeStudyActivityRepository();
  const ledger = new XpLedger(new FakeXpEventRepository());
  const studyDays = new StudyDays(activities, ledger);
  const community = { facts: { joinedStudyRoom: false, publishedPost: false } };
  const ai = { facts: { usedResume: false, usedInterview: false } };
  const simulado = { finished: false };
  const builder = new AlbumBuilder(
    users,
    kit.trails,
    studyDays,
    unlocks,
    { factsOf: () => Promise.resolve(community.facts) },
    { factsOf: () => Promise.resolve(ai.facts) },
    { hasFinished: () => Promise.resolve(simulado.finished) },
  );
  return { ...kit, ledger, users, unlocks, activities, community, ai, simulado, builder };
}
