import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/ia/curriculo/resultado')({
  beforeLoad: () => {
    throw redirect({ to: '/redacao' });
  },
});
