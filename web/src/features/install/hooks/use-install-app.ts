import { useState, useSyncExternalStore } from 'react';
import {
  canOfferInstall,
  detectPlatform,
  openInstallPrompt,
  subscribeToInstall,
} from '../domain/install-prompt';

export function useInstallApp() {
  const available = useSyncExternalStore(subscribeToInstall, canOfferInstall);
  const [guideOpen, setGuideOpen] = useState(false);
  return {
    available,
    guide: detectPlatform() === 'ios' ? ('ios' as const) : ('android' as const),
    guideOpen,
    install: () => {
      void openInstallPrompt().then((opened) => {
        if (!opened) setGuideOpen(true);
      });
    },
    closeGuide: () => {
      setGuideOpen(false);
    },
  };
}
