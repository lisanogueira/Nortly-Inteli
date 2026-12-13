import { createFileRoute } from '@tanstack/react-router';
import { WritingLabPage } from '@/features/writing-lab';

export const Route = createFileRoute('/_app/redacao/')({
  component: WritingLabPage,
});
