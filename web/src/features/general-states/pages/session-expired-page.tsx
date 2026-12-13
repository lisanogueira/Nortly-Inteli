import { CenteredStateLayout } from '../components/centered-state-layout';
import { SessionExpiredState } from '../components/session-expired-state';

export function SessionExpiredPage() {
  return (
    <CenteredStateLayout>
      <SessionExpiredState />
    </CenteredStateLayout>
  );
}
