import { useEffect, useState } from 'react';

export function useCountdown(deadlineIso: string, onExpire: () => void): number {
  const deadline = new Date(deadlineIso).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  const remaining = Math.max(0, deadline - now);
  useEffect(() => {
    if (remaining === 0) onExpire();
  }, [remaining, onExpire]);
  return remaining;
}
