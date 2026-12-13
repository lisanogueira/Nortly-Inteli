import { createFileRoute } from '@tanstack/react-router';
import { NotificationsPage } from '@/features/profile';

export const Route = createFileRoute('/_app/perfil/notificacoes')({
  component: NotificationsPage,
});
