import { createFileRoute } from '@tanstack/react-router';
import { TrailReviewPage } from '@admin/features/trails';
export const Route = createFileRoute('/_admin/trilhas/$trailId/revisar')({ component: Page });
function Page() {
  const { trailId } = Route.useParams();
  return <TrailReviewPage trailId={trailId} />;
}
