import type { PrivacyPreview } from '../interfaces/profile.interface';

const firstLevelXp = 100;
const levelStepXp = 50;

export function useLevelProgress(preview: PrivacyPreview): number {
  const levelSize = firstLevelXp + levelStepXp * (preview.level - 1);
  return ((levelSize - preview.xpToNextLevel) / levelSize) * 100;
}
