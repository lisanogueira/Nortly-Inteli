import { createFileRoute } from '@tanstack/react-router';
import { ProjectLabPage } from '@/features/project-lab';

export const Route = createFileRoute('/_app/projeto/')({
  component: ProjectLabPage,
});
