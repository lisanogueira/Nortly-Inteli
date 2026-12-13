import { createFileRoute } from '@tanstack/react-router';
import { TrailEditorPage } from '@admin/features/trails';

export const Route = createFileRoute('/_admin/trilhas/rascunhos/$draftId')({ component: Page });

function Page() {
  const { draftId } = Route.useParams();
  return <TrailEditorPage draftId={draftId} />;
}
