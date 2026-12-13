import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/ia/')({
  beforeLoad: () => {
    throw redirect({ to: '/redacao' });
  },
});
