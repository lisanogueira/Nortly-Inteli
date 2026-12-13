import { getRouteApi } from '@tanstack/react-router';
import { CenteredStateLayout } from '../components/centered-state-layout';
import { AccountBlockedState } from '../components/account-blocked-state';

const route = getRouteApi('/conta-bloqueada');

export function AccountBlockedPage() {
  const { motivo, ate } = route.useSearch();
  return (
    <CenteredStateLayout>
      <AccountBlockedState reason={motivo} until={ate ?? null} />
    </CenteredStateLayout>
  );
}
