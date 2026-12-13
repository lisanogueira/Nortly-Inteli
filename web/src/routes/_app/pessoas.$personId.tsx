import { createFileRoute } from '@tanstack/react-router';
import { PersonPage } from '@/features/community';

export const Route = createFileRoute('/_app/pessoas/$personId')({
  component: PersonRoute,
});

function PersonRoute() {
  const { personId } = Route.useParams();
  return <PersonPage personId={personId} />;
}
