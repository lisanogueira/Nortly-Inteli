import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/plano/pagamento')({
  beforeLoad: () => {
    throw redirect({ to: '/' });
  },
});
