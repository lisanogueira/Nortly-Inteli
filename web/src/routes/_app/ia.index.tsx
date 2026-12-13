import { createFileRoute } from '@tanstack/react-router';
import { AiHubPage } from '@/features/ai-tools';

export const Route = createFileRoute('/_app/ia/')({
  component: AiHubPage,
});
