import { createFileRoute } from '@tanstack/react-router';
import { SimuladoPage } from '@/features/simulado';

export const Route = createFileRoute('/_app/simulado/')({
  component: SimuladoPage,
});
