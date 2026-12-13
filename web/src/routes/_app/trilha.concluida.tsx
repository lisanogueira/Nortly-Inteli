import { createFileRoute, redirect } from '@tanstack/react-router';
import { TrailCompletedPage, trailCompletionQueryOptions } from '@/features/trail';
import { ApiError } from '@/shared/lib/api-error';

export const Route = createFileRoute('/_app/trilha/concluida')({
  loader: async ({ context }) => {
    try {
      await context.queryClient.query(trailCompletionQueryOptions());
    } catch (error) {
      if (error instanceof ApiError && error.code === 'trail_not_completed') {
        throw redirect({ to: '/' });
      }
    }
  },
  component: TrailCompletedPage,
});
