import type { IconName } from '@/shared/ui/icon-registry';

export type NavKey =
  | 'trail'
  | 'simulado'
  | 'writing'
  | 'projeto'
  | 'edital'
  | 'progress'
  | 'album'
  | 'community'
  | 'profile';

export interface NavItem {
  key: NavKey;
  to:
    | '/'
    | '/simulado'
    | '/redacao'
    | '/projeto'
    | '/edital'
    | '/progresso'
    | '/album'
    | '/comunidade'
    | '/perfil';
  icon: IconName;
  matches: (pathname: string) => boolean;
}

const profilePaths = ['/perfil', '/plano', '/mentoria'];

export const navItems: NavItem[] = [
  {
    key: 'trail',
    to: '/',
    icon: 'trail',
    matches: (pathname) =>
      pathname === '/' ||
      ['/tarefas', '/etapas', '/trilha'].some((path) => pathname.startsWith(path)),
  },
  {
    key: 'simulado',
    to: '/simulado',
    icon: 'timer',
    matches: (pathname) => pathname.startsWith('/simulado'),
  },
  {
    key: 'writing',
    to: '/redacao',
    icon: 'edit',
    matches: (pathname) => pathname.startsWith('/redacao'),
  },
  {
    key: 'projeto',
    to: '/projeto',
    icon: 'users',
    matches: (pathname) => pathname.startsWith('/projeto'),
  },
  {
    key: 'edital',
    to: '/edital',
    icon: 'calendar',
    matches: (pathname) => pathname.startsWith('/edital'),
  },
  {
    key: 'progress',
    to: '/progresso',
    icon: 'bolt',
    matches: (pathname) =>
      ['/progresso', '/ranking', '/timer'].some((path) => pathname.startsWith(path)),
  },
  {
    key: 'album',
    to: '/album',
    icon: 'album',
    matches: (pathname) => pathname.startsWith('/album'),
  },
  {
    key: 'community',
    to: '/comunidade',
    icon: 'chat',
    matches: (pathname) =>
      ['/comunidade', '/salas', '/pessoas'].some((path) => pathname.startsWith(path)),
  },
  {
    key: 'profile',
    to: '/perfil',
    icon: 'user',
    matches: (pathname) => profilePaths.some((path) => pathname.startsWith(path)),
  },
];
