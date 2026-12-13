import { createFileRoute } from '@tanstack/react-router';
import { StudyTimerPage } from '@/features/progress';

export const Route = createFileRoute('/_app/timer')({
  component: StudyTimerPage,
});
