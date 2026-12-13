import { createFileRoute } from '@tanstack/react-router';
import { PaymentPage } from '@/features/plan';

export const Route = createFileRoute('/_app/plano/pagamento')({
  component: PaymentPage,
});
