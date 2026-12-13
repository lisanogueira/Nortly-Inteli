import { CenteredStateLayout } from '../components/centered-state-layout';
import { NotFoundState } from '../components/not-found-state';

export function StandaloneNotFoundPage() {
  return (
    <CenteredStateLayout>
      <NotFoundState />
    </CenteredStateLayout>
  );
}
