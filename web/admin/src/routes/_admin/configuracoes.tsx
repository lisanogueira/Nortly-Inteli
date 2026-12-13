import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@admin/features/settings';
export const Route = createFileRoute('/_admin/configuracoes')({ component: SettingsPage });
