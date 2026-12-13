import { createFileRoute, redirect } from '@tanstack/react-router';
import { StickerRevealHost } from '@/features/album';
import { meQueryOptions } from '@/features/auth';
import { TaskPage, taskQueryOptions } from '@/features/task';

export const Route = createFileRoute('/tarefas/$taskId')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.query(meQueryOptions()).catch(() => null);
    if (!user) throw redirect({ to: '/entrar' });
    if (!user.onboardingCompleted) throw redirect({ to: '/onboarding' });
  },
  loader: ({ context, params }) => {
    void context.queryClient.query(taskQueryOptions(params.taskId)).catch(() => undefined);
  },
  component: TaskRoute,
});

function TaskRoute() {
  const { taskId } = Route.useParams();
  return (
    <>
      <TaskPage taskId={taskId} />
      <StickerRevealHost />
    </>
  );
}
