import { createFileRoute } from '@tanstack/react-router';
import { UsersPage } from '@admin/features/users';
export const Route = createFileRoute('/_admin/usuarios/')({ component: UsersPage });
