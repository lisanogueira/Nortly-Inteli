import { createFileRoute } from '@tanstack/react-router';
import { TrailPage, trailQueryOptions } from '@/features/trail';

export const Route = createFileRoute('/_app/')({
  loader: ({ context }) => {
    void context.queryClient.query(trailQueryOptions()).catch(() => undefined);
  },
  component: TrailPage,
});
