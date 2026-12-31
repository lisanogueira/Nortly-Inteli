import { useEffect, useState } from 'react';

const storageKey = 'nortly-update-reload';
const minimumGapMs = 60_000;
const staleFilePattern = /mime type|dynamically imported module|module script|unable to preload/i;

function claimReload(): boolean {
  try {
    const last = Number(sessionStorage.getItem(storageKey) ?? '0');
    if (Date.now() - last < minimumGapMs) return false;
    sessionStorage.setItem(storageKey, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

export function useReloadAfterUpdate(error: unknown): boolean {
  const stale = error instanceof Error && staleFilePattern.test(error.message);
  const [reloading, setReloading] = useState(stale);
  useEffect(() => {
    if (!stale) return;
    if (claimReload()) {
      window.location.reload();
      return;
    }
    const timer = setTimeout(() => {
      setReloading(false);
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [stale]);
  return reloading;
}
