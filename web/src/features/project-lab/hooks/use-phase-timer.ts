import { useEffect, useState } from 'react';

interface TimerState {
  startedAt: number | null;
  elapsedBefore: number;
}

export interface PhaseTimer {
  remainingSeconds: number;
  running: boolean;
  started: boolean;
  toggle: () => void;
  reset: () => void;
}

export function usePhaseTimer(totalSeconds: number): PhaseTimer {
  const [state, setState] = useState<TimerState>({ startedAt: null, elapsedBefore: 0 });
  const [now, setNow] = useState(() => Date.now());
  const running = state.startedAt !== null;
  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [running]);
  const elapsed =
    state.elapsedBefore + (state.startedAt === null ? 0 : Math.max(0, now - state.startedAt));
  return {
    remainingSeconds: Math.max(0, Math.ceil(totalSeconds - elapsed / 1000)),
    running,
    started: running || state.elapsedBefore > 0,
    toggle: () => {
      const current = Date.now();
      setNow(current);
      setState((previous) =>
        previous.startedAt === null
          ? { ...previous, startedAt: current }
          : {
              startedAt: null,
              elapsedBefore: previous.elapsedBefore + current - previous.startedAt,
            },
      );
    },
    reset: () => {
      setState({ startedAt: null, elapsedBefore: 0 });
    },
  };
}
