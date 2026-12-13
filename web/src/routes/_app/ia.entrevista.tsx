import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/ia/entrevista')({
  beforeLoad: () => {
    throw redirect({ to: '/redacao' });
  },
});
