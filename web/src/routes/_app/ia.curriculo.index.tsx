import { createFileRoute } from '@tanstack/react-router';
import { ResumeUploadPage } from '@/features/ai-tools';

export const Route = createFileRoute('/_app/ia/curriculo/')({
  component: ResumeUploadPage,
});
