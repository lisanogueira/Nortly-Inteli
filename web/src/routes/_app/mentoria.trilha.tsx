import { createFileRoute } from '@tanstack/react-router';
import { TrailPage } from '@/features/mentorship';

export const Route = createFileRoute('/_app/mentoria/trilha')({
  component: TrailPage,
});
