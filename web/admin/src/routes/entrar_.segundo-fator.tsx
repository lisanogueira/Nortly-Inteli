import { createFileRoute } from '@tanstack/react-router';
import { SecondFactorPage } from '@admin/features/auth';

export const Route = createFileRoute('/entrar_/segundo-fator')({ component: SecondFactorPage });
