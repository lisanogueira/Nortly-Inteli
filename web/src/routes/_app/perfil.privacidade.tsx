import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPage } from '@/features/profile';

export const Route = createFileRoute('/_app/perfil/privacidade')({
  component: PrivacyPage,
});
