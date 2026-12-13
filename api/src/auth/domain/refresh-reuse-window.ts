export const refreshReuseWindowMs = 30_000;

export function rotatedWithinReuseWindow(rotatedAt: Date | null, now: Date): boolean {
  if (rotatedAt === null) return false;
  return now.getTime() - rotatedAt.getTime() < refreshReuseWindowMs;
}
