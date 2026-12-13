import { ModerationCaseDecisions } from '../src/moderation/moderation-case-decisions';
import { ModerationCases, type OpenCaseInput } from '../src/moderation/moderation-cases';
import { FakeClock } from './fakes/clock';
import { fakeDatabase } from './fakes/database';
import { FakeModerationCaseRepository } from './fakes/moderation-case-repository';

export function moderationKit() {
  const repository = new FakeModerationCaseRepository();
  const clock = new FakeClock(new Date('2026-10-26T15:00:00Z'));
  const database = fakeDatabase();
  const moderation = new ModerationCases(repository);
  const decisions = new ModerationCaseDecisions(repository, moderation);
  return { repository, clock, database, moderation, decisions };
}

export function reportOf(overrides: Partial<OpenCaseInput> = {}): OpenCaseInput {
  return {
    target: { type: 'post', id: 'post-1' },
    authorId: 'author-1',
    reason: 'spam',
    evidence: {
      excerpt: 'Texto denunciado',
      createdAt: '2026-10-26T10:00:00.000Z',
      authorName: 'Autora',
      context: null,
    },
    ...overrides,
  };
}
