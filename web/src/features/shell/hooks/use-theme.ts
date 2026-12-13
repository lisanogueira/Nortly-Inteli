import { useState } from 'react';

export type Theme = 'light' | 'dark';

const storageKey = 'nortly-theme';

function readTheme(): Theme {
  return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  if (theme === 'dark') {
    document.documentElement.dataset['theme'] = 'dark';
  } else {
    delete document.documentElement.dataset['theme'];
  }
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
  const [theme, setTheme] = useState<Theme>(readTheme);
  return {
    dark: theme === 'dark',
    setDark: (dark) => {
      const next: Theme = dark ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    },
  };
}
