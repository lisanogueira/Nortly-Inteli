import { productRules } from '../../config/product-rules';

const maxPercentBeforeLevelUp = 99;

export interface LevelInfo {
  level: number;
  progressPercent: number;
  toNextLevel: number;
}

export function levelFor(totalXp: number): LevelInfo {
  let level = 1;
  let floor = 0;
  let step = productRules.firstLevelXp;
  while (totalXp >= floor + step) {
    floor += step;
    level += 1;
    step = productRules.firstLevelXp + productRules.levelStepIncreaseXp * (level - 1);
  }
  return {
    level,
    progressPercent: Math.min(
      maxPercentBeforeLevelUp,
      Math.round(((totalXp - floor) / step) * 100),
    ),
    toNextLevel: floor + step - totalXp,
  };
}
