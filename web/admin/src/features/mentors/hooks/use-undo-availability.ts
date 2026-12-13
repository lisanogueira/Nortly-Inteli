import { useEffect, useState } from 'react';

export function useUndoAvailability(until: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  return until !== null && Date.parse(until) > now;
}
