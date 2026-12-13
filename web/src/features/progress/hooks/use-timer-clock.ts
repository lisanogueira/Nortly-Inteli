import { useEffect, useEffectEvent, useState } from 'react';

const tickMs = 250;
const awayToleranceMs = 2 * 60 * 1000;

export type ClockPhase = 'idle' | 'running' | 'paused' | 'finished';

interface ClockState {
  phase: ClockPhase;
  accumulatedMs: number;
  startedAt: number | null;
  now: number;
  hiddenAt: number | null;
  autoPaused: boolean;
}

const initialClock: ClockState = {
  phase: 'idle',
  accumulatedMs: 0,
  startedAt: null,
  now: 0,
  hiddenAt: null,
  autoPaused: false,
};

function elapsedAt(state: ClockState, current: number): number {
  return state.accumulatedMs + (state.startedAt === null ? 0 : current - state.startedAt);
}

export interface TimerClock {
  phase: ClockPhase;
  remainingSeconds: number;
  remainingRatio: number;
  autoPaused: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
}

export function useTimerClock(
  totalSeconds: number,
  onFinish: (seconds: number) => void,
): TimerClock {
  const totalMs = totalSeconds * 1000;
  const [state, setState] = useState<ClockState>(initialClock);
  const ticking = state.startedAt !== null;

  const tick = useEffectEvent(() => {
    const current = Date.now();
    if (elapsedAt(state, current) < totalMs) {
      setState({ ...state, now: current });
      return;
    }
    setState({ ...initialClock, phase: 'finished', accumulatedMs: totalMs, now: current });
    onFinish(totalSeconds);
  });

  const handleVisibility = useEffectEvent(() => {
    const current = Date.now();
    if (document.visibilityState === 'hidden') {
      if (state.phase !== 'running') return;
      setState({
        ...state,
        phase: 'paused',
        accumulatedMs: elapsedAt(state, current),
        startedAt: null,
        now: current,
        hiddenAt: current,
      });
      return;
    }
    if (state.hiddenAt === null) return;
    if (current - state.hiddenAt <= awayToleranceMs) {
      setState({ ...state, phase: 'running', startedAt: current, now: current, hiddenAt: null });
      return;
    }
    setState({ ...state, hiddenAt: null, autoPaused: true, now: current });
  });

  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => {
      tick();
    }, tickMs);
    return () => {
      window.clearInterval(id);
    };
  }, [ticking]);

  useEffect(() => {
    const listener = () => {
      handleVisibility();
    };
    document.addEventListener('visibilitychange', listener);
    return () => {
      document.removeEventListener('visibilitychange', listener);
    };
  }, []);

  const elapsedMs = Math.min(totalMs, elapsedAt(state, state.now));
  const remainingMs = totalMs - elapsedMs;
  return {
    phase: state.phase,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    remainingRatio: totalMs === 0 ? 0 : remainingMs / totalMs,
    autoPaused: state.autoPaused,
    start: () => {
      const current = Date.now();
      setState({ ...initialClock, phase: 'running', startedAt: current, now: current });
    },
    pause: () => {
      if (state.startedAt === null) return;
      const current = Date.now();
      setState({
        ...state,
        phase: 'paused',
        accumulatedMs: elapsedAt(state, current),
        startedAt: null,
        now: current,
      });
    },
    resume: () => {
      if (state.phase !== 'paused') return;
      const current = Date.now();
      setState({
        ...state,
        phase: 'running',
        startedAt: current,
        now: current,
        hiddenAt: null,
        autoPaused: false,
      });
    },
    reset: () => {
      setState(initialClock);
    },
  };
}
