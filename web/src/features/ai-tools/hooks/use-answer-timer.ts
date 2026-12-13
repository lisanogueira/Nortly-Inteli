import { useEffect, useEffectEvent, useState } from 'react';

const tickMs = 250;

interface ElapsedState {
  key: string | null;
  seconds: number;
}

export function useAnswerTimer(maxSeconds: number, runKey: string | null, onTimeout: () => void) {
  const [elapsed, setElapsed] = useState<ElapsedState>({ key: null, seconds: 0 });
  const timeout = useEffectEvent(onTimeout);

  useEffect(() => {
    if (runKey === null) return;
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      const seconds = (Date.now() - startedAt) / 1000;
      setElapsed({ key: runKey, seconds });
      if (seconds >= maxSeconds) {
        window.clearInterval(id);
        timeout();
      }
    }, tickMs);
    return () => {
      window.clearInterval(id);
    };
  }, [runKey, maxSeconds]);

  const elapsedSeconds = elapsed.key === runKey ? Math.min(maxSeconds, elapsed.seconds) : 0;
  return {
    elapsedSeconds,
    remainingSeconds: Math.max(0, Math.ceil(maxSeconds - elapsedSeconds)),
  };
}
