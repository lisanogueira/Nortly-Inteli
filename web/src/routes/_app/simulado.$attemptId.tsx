import { createFileRoute } from '@tanstack/react-router';
import { AttemptPage, attemptQueryOptions } from '@/features/simulado';

export const Route = createFileRoute('/_app/simulado/$attemptId')({
  loader: ({ context, params }) => {
    void context.queryClient.query(attemptQueryOptions(params.attemptId)).catch(() => undefined);
  },
  component: AttemptRoute,
});

function AttemptRoute() {
  const { attemptId } = Route.useParams();
  return <AttemptPage attemptId={attemptId} />;
}
