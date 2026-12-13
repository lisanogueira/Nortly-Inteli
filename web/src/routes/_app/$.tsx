import { createFileRoute } from '@tanstack/react-router';
import { NotFoundPage } from '@/features/general-states';

export const Route = createFileRoute('/_app/$')({
  component: NotFoundPage,
});
