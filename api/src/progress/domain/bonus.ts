import { productRules } from '../../config/product-rules';
import type { StreakView } from './streak';

export interface BonusView {
  xp: number;
  everyDays: number;
  received: boolean;
  daysToNext: number;
}

export function bonusOf(streak: StreakView, bonusDays: string[]): BonusView {
  const { runStart } = streak;
  const received = runStart !== null && bonusDays.some((day) => day >= runStart);
  return {
    xp: productRules.streakBonusXp,
    everyDays: productRules.streakBonusEveryDays,
    received,
    daysToNext:
      productRules.streakBonusEveryDays - (streak.current % productRules.streakBonusEveryDays),
  };
}
