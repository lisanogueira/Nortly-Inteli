import { createFileRoute } from '@tanstack/react-router';
import { AdminLayout } from '@admin/features/shell';
export const Route = createFileRoute('/_admin')({ component: AdminLayout });
