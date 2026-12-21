import { createFileRoute } from '@tanstack/react-router';
import { MethodologyPage } from '@/features/methodology';

export const Route = createFileRoute('/_app/metodologia')({
  component: MethodologyPage,
});
