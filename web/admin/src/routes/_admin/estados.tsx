import { createFileRoute } from '@tanstack/react-router';
import { StatesPage } from '@admin/features/shell';
export const Route = createFileRoute('/_admin/estados')({ component: StatesPage });
