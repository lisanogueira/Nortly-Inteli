import { adminEnv } from './env';

const integratedPaths = [
  '/',
  '/mentores',
  '/equipe',
  '/configuracoes',
  '/trilhas',
  '/denuncias',
  '/usuarios',
];

export const firstIntegratedPath = '/mentores';

export function isAreaIntegrated(pathname: string): boolean {
  if (adminEnv.apiMock) return true;
  return integratedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
