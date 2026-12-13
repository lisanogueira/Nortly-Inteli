import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/ia/curriculo/')({
  beforeLoad: () => {
    throw redirect({ to: '/redacao' });
  },
});
