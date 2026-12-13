import { createFileRoute } from '@tanstack/react-router';
import { CareerPage } from '@admin/features/trails';

export const Route = createFileRoute('/_admin/trilhas/carreiras/$careerId')({ component: Page });

function Page() {
  const { careerId } = Route.useParams();
  return <CareerPage careerId={careerId} />;
}
