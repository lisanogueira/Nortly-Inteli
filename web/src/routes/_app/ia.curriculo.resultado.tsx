import { createFileRoute } from '@tanstack/react-router';
import { ResumeResultPage } from '@/features/ai-tools';

export const Route = createFileRoute('/_app/ia/curriculo/resultado')({
  component: ResumeResultPage,
});
