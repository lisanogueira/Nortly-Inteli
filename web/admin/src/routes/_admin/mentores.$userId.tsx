import { createFileRoute } from '@tanstack/react-router';
import { MentorDetailPage } from '@admin/features/mentors';
export const Route = createFileRoute('/_admin/mentores/$userId')({ component: Page });
function Page() {
  const { userId } = Route.useParams();
  return <MentorDetailPage userId={userId} />;
}
