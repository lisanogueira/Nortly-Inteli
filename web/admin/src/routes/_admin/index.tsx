import { createFileRoute } from '@tanstack/react-router';
import { OverviewPage } from '@admin/features/overview';
export const Route = createFileRoute('/_admin/')({ component: OverviewPage });
