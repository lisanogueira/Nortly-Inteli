import { useEffect, useState } from 'react';

const tickMs = 250;

export function useElapsedSteps(startedAt: number | null, stepMs: number, maxStep: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, tickMs);
    return () => {
      window.clearInterval(id);
    };
  }, [startedAt]);
  if (startedAt === null) return 0;
  return Math.min(maxStep, Math.max(0, Math.floor((now - startedAt) / stepMs)));
}
