import { useState } from 'react';
import type { BrowserPermission } from '../interfaces/notifications.interface';

function readPermission(): BrowserPermission {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function useBrowserNotifications() {
  const [permission, setPermission] = useState<BrowserPermission>(readPermission);
  return {
    permission,
    request: () => {
      if (!('Notification' in window)) return;
      void Notification.requestPermission().then(setPermission);
    },
  };
}
