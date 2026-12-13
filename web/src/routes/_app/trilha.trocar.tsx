import { createFileRoute } from '@tanstack/react-router';
import { SwitchTrailPage, trailCareersQueryOptions } from '@/features/trail';

export const Route = createFileRoute('/_app/trilha/trocar')({
  loader: ({ context }) => {
    void context.queryClient.query(trailCareersQueryOptions()).catch(() => undefined);
  },
  component: SwitchTrailPage,
});
