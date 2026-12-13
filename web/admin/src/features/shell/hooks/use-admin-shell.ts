import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
export function useAdminShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scenario, setScenario] = useState(
    () => sessionStorage.getItem('nortly-admin-scenario') ?? 'normal',
  );
  const client = useQueryClient();
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const close = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener('change', close);
    return () => {
      media.removeEventListener('change', close);
    };
  }, []);
  function changeScenario(value: string) {
    setScenario(value);
    sessionStorage.setItem('nortly-admin-scenario', value);
    if (value === 'expired') {
      sessionStorage.removeItem('nortly-admin-preview-session');
      window.dispatchEvent(new Event('nortly-admin-session-expired'));
    } else {
      void client.invalidateQueries();
    }
  }
  function reset() {
    sessionStorage.removeItem('nortly-admin-scenario');
    window.location.reload();
  }
  return { menuOpen, setMenuOpen, scenario, changeScenario, reset };
}
