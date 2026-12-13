import { createFileRoute } from '@tanstack/react-router';
import { MentorshipPage } from '@/features/mentorship';

export const Route = createFileRoute('/_app/perfil/mentoria')({
  component: MentorshipPage,
});
