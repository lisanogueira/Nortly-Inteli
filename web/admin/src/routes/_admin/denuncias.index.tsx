import { createFileRoute } from '@tanstack/react-router';
import { ModerationPage } from '@admin/features/moderation';
export const Route = createFileRoute('/_admin/denuncias/')({ component: ModerationPage });
