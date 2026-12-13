import { useState } from 'react';
import { useAdminSession } from '@admin/features/auth';

export type TrailsTab = 'proposals' | 'careers';

export function useTrailsPage() {
  const { session } = useAdminSession();
  const founder = session?.role === 'founder';
  const [tab, setTab] = useState<TrailsTab>('proposals');
  return { founder, tab: founder ? tab : 'proposals', setTab };
}
