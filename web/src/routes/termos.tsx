import { createFileRoute } from '@tanstack/react-router';
import { TermsPage } from '@/features/legal';

export const Route = createFileRoute('/termos')({
  component: TermsPage,
});
