import { createFileRoute } from '@tanstack/react-router';
import { EditalPage } from '@/features/edital';

export const Route = createFileRoute('/_app/edital')({
  component: EditalPage,
});
