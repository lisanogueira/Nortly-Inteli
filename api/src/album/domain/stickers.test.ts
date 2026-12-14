import {
  isStickerId,
  revokedBy,
  stickerGroups,
  stickerIds,
  unlockedBy,
  type StickerFacts,
  type StickerId,
} from './stickers';

const none: StickerFacts = {
  onboardingCompleted: false,
  hasStudyDay: false,
  bestStreak: 0,
  completedTask: false,
  perfectQuiz: false,
  closedStage: false,
  completedMentorTask: false,
  completedTrail: false,
  joinedStudyRoom: false,
  publishedPost: false,
  usedResume: false,
  usedInterview: false,
};

const cases: [StickerId, Partial<StickerFacts>][] = [
  ['welcome', { onboardingCompleted: true }],
  ['first-day', { hasStudyDay: true }],
  ['fire-week', { bestStreak: 7 }],
  ['full-month', { bestStreak: 30 }],
  ['first-task', { completedTask: true }],
  ['first-try', { perfectQuiz: true }],
  ['stage-closed', { closedStage: true }],
  ['in-group', { joinedStudyRoom: true }],
  ['first-post', { publishedPost: true }],
  ['with-mentor', { completedMentorTask: true }],
  ['resume', { usedResume: true }],
  ['interview', { usedInterview: true }],
  ['trail-complete', { completedTrail: true }],
];

it('unlocks nothing without facts', () => {
  expect(unlockedBy(none).size).toBe(0);
});

it.each(cases)('unlocks %s from its own fact only', (id, fact) => {
  expect([...unlockedBy({ ...none, ...fact })]).toEqual(
    id === 'full-month' ? ['fire-week', id] : [id],
  );
});

it('has a rule and a group for each of the thirteen stickers', () => {
  expect(stickerIds).toHaveLength(13);
  expect(Object.keys(stickerGroups).sort()).toEqual([...stickerIds].sort());
  expect(cases.map(([id]) => id).sort()).toEqual([...stickerIds].sort());
});

it('keeps the streak stickers below their thresholds', () => {
  expect(unlockedBy({ ...none, bestStreak: 6 }).size).toBe(0);
  expect(unlockedBy({ ...none, bestStreak: 29 }).has('full-month')).toBe(false);
});

it('recognizes sticker ids', () => {
  expect(isStickerId('welcome')).toBe(true);
  expect(isStickerId('xyz')).toBe(false);
});

it('takes back progress stickers when no quiz really passed', () => {
  expect(revokedBy(none, ['welcome', 'first-task', 'stage-closed'])).toEqual([
    'first-task',
    'stage-closed',
  ]);
  expect(revokedBy({ ...none, completedTask: true }, ['first-task', 'stage-closed'])).toEqual([]);
  expect(revokedBy({ ...none, completedTask: true }, ['first-try'])).toEqual(['first-try']);
});
