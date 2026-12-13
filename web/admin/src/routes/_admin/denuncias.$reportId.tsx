import { createFileRoute } from '@tanstack/react-router';
import { CaseDetailPage } from '@admin/features/moderation';
export const Route = createFileRoute('/_admin/denuncias/$reportId')({ component: Page });
function Page() {
  const { reportId } = Route.useParams();
  return <CaseDetailPage caseId={reportId} />;
}
