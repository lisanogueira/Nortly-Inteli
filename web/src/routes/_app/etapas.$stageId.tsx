import { createFileRoute } from '@tanstack/react-router';
import { StagePage, stageQueryOptions } from '@/features/trail';

export const Route = createFileRoute('/_app/etapas/$stageId')({
  loader: ({ context, params }) => {
    void context.queryClient.query(stageQueryOptions(params.stageId)).catch(() => undefined);
  },
  component: StageRoute,
});

function StageRoute() {
  const { stageId } = Route.useParams();
  return <StagePage stageId={stageId} />;
}
