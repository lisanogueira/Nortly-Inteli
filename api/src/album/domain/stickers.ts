export const stickerIds = [
  'welcome',
  'first-day',
  'fire-week',
  'full-month',
  'first-task',
  'first-try',
  'stage-closed',
  'in-group',
  'first-post',
  'with-mentor',
  'resume',
  'interview',
  'trail-complete',
] as const;

export type StickerId = (typeof stickerIds)[number];

export type StickerGroup = 'habit' | 'study' | 'community' | 'ai';

export interface StickerFacts {
  onboardingCompleted: boolean;
  hasStudyDay: boolean;
  bestStreak: number;
  completedTask: boolean;
  perfectQuiz: boolean;
  closedStage: boolean;
  completedMentorTask: boolean;
  completedTrail: boolean;
  joinedStudyRoom: boolean;
  publishedPost: boolean;
  usedResume: boolean;
  usedInterview: boolean;
}

export interface StickerView {
  id: StickerId;
  group: StickerGroup;
  unlocked: boolean;
  isNew: boolean;
}

export interface Album {
  stickers: StickerView[];
  unlockedCount: number;
  total: number;
}

export const stickerGroups: Record<StickerId, StickerGroup> = {
  welcome: 'habit',
  'first-day': 'habit',
  'fire-week': 'habit',
  'full-month': 'habit',
  'first-task': 'study',
  'first-try': 'study',
  'stage-closed': 'study',
  'in-group': 'community',
  'first-post': 'community',
  'with-mentor': 'community',
  resume: 'ai',
  interview: 'ai',
  'trail-complete': 'ai',
};

const fireWeekStreak = 7;
const fullMonthStreak = 30;

const rules: Record<StickerId, (facts: StickerFacts) => boolean> = {
  welcome: (facts) => facts.onboardingCompleted,
  'first-day': (facts) => facts.hasStudyDay,
  'fire-week': (facts) => facts.bestStreak >= fireWeekStreak,
  'full-month': (facts) => facts.bestStreak >= fullMonthStreak,
  'first-task': (facts) => facts.completedTask,
  'first-try': (facts) => facts.perfectQuiz,
  'stage-closed': (facts) => facts.closedStage,
  'in-group': (facts) => facts.joinedStudyRoom,
  'first-post': (facts) => facts.publishedPost,
  'with-mentor': (facts) => facts.completedMentorTask,
  resume: (facts) => facts.usedResume,
  interview: (facts) => facts.usedInterview,
  'trail-complete': (facts) => facts.completedTrail,
};

const progressStickers: readonly StickerId[] = [
  'first-task',
  'stage-closed',
  'with-mentor',
  'trail-complete',
];

export function revokedBy(facts: StickerFacts, unlocked: readonly string[]): StickerId[] {
  const stale: StickerId[] = [];
  if (!facts.completedTask) stale.push(...progressStickers);
  if (!facts.perfectQuiz) stale.push('first-try');
  return stickerIds.filter((id) => stale.includes(id) && unlocked.includes(id));
}

export function isStickerId(value: string): value is StickerId {
  return stickerIds.some((id) => id === value);
}

export function unlockedBy(facts: StickerFacts): Set<StickerId> {
  return new Set(stickerIds.filter((id) => rules[id](facts)));
}
