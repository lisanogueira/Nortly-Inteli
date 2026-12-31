import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const storageKey = 'nortly-theme';
const changeEvent = 'nortly:tema';

function readTheme(): Theme {
  return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
  };
}

function applyTheme(theme: Theme) {
  if (theme === 'dark') {
    document.documentElement.dataset['theme'] = 'dark';
  } else {
    delete document.documentElement.dataset['theme'];
  }
  window.dispatchEvent(new Event(changeEvent));
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    return;
  }
}

export interface ThemeController {
  dark: boolean;
  setDark: (dark: boolean) => void;
}

export function useTheme(): ThemeController {
  const theme = useSyncExternalStore(subscribe, readTheme);
  return {
    dark: theme === 'dark',
    setDark: (dark) => {
      applyTheme(dark ? 'dark' : 'light');
    },
  };
}
