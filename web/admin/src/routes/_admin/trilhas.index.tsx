import { createFileRoute } from '@tanstack/react-router';
import { TrailsPage } from '@admin/features/trails';
export const Route = createFileRoute('/_admin/trilhas/')({ component: TrailsPage });
