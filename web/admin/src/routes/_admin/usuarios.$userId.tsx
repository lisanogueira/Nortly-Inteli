import { createFileRoute } from '@tanstack/react-router';
import { UserDetailPage } from '@admin/features/users';
export const Route = createFileRoute('/_admin/usuarios/$userId')({ component: Page });
function Page() {
  const { userId } = Route.useParams();
  return <UserDetailPage userId={userId} />;
}
