import { createFileRoute } from '@tanstack/react-router';
import { SessionExpiredPage } from '@/features/general-states';

export const Route = createFileRoute('/sessao-expirada')({
  component: SessionExpiredPage,
});
