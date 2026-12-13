import { useEffect, useId, useState } from 'react';

export interface UserMenuController {
  open: boolean;
  rootId: string;
  triggerId: string;
  toggle: () => void;
  close: () => void;
}

export function useUserMenu(): UserMenuController {
  const [open, setOpen] = useState(false);
  const rootId = useId();
  const triggerId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const root = document.getElementById(rootId);
      if (event.target instanceof Node && root?.contains(event.target)) return;
      setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      document.getElementById(triggerId)?.focus();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, rootId, triggerId]);

  return {
    open,
    rootId,
    triggerId,
    toggle: () => {
      setOpen((current) => !current);
    },
    close: () => {
      setOpen(false);
    },
  };
}
