import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/plano/')({
  beforeLoad: () => {
    throw redirect({ to: '/' });
  },
});
