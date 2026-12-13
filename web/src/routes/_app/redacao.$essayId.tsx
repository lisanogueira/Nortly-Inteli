import { createFileRoute } from '@tanstack/react-router';
import { EssayPage, essayQueryOptions } from '@/features/writing-lab';

export const Route = createFileRoute('/_app/redacao/$essayId')({
  loader: ({ context, params }) => {
    void context.queryClient.query(essayQueryOptions(params.essayId)).catch(() => undefined);
  },
  component: EssayRoute,
});

function EssayRoute() {
  const { essayId } = Route.useParams();
  return <EssayPage essayId={essayId} />;
}
