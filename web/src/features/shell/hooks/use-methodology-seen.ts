import { useSyncExternalStore } from 'react';

const storageKey = 'nortly.metodologia.vista';
const changeEvent = 'nortly:metodologia-vista';

function readSeen(): boolean {
  try {
    return window.localStorage.getItem(storageKey) === '1';
  } catch {
    return true;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function markMethodologySeen(): void {
  try {
    window.localStorage.setItem(storageKey, '1');
  } catch {
    return;
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function useMethodologySeen(): boolean {
  return useSyncExternalStore(subscribe, readSeen, () => true);
}
