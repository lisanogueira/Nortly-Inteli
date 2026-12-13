import type { TourPlacement } from '@/shared/ui/tour-geometry';
import type { shellPtBr } from '../i18n/pt-br';

export type TourScreen = 'trail' | 'progress' | 'album' | 'community' | 'ai' | 'profile';

export type TourStepKey = keyof typeof shellPtBr.tours.steps;

export interface TourStepDefinition {
  key: TourStepKey;
  target: string;
  placement?: TourPlacement;
}

const screenByPath: Record<string, TourScreen> = {
  '/': 'trail',
  '/progresso': 'progress',
  '/album': 'album',
  '/comunidade': 'community',
  '/ia': 'ai',
  '/perfil': 'profile',
};

export function isTourScreen(value: unknown): value is TourScreen {
  return (
    typeof value === 'string' && Object.values(screenByPath).some((screen) => screen === value)
  );
}

export function tourScreenFor(pathname: string): TourScreen | null {
  return screenByPath[pathname.replace(/\/$/, '') || '/'] ?? null;
}

export const tourSteps: Record<TourScreen, TourStepDefinition[]> = {
  trail: [
    { key: 'stage', target: '[data-tour="stage"]', placement: 'bottom' },
    { key: 'path', target: '[data-tour="path"]', placement: 'top' },
    { key: 'stats', target: '[data-tour="stats"]', placement: 'bottom' },
    { key: 'progressNav', target: '[data-nav="progress"]', placement: 'right' },
    { key: 'communityNav', target: '[data-nav="community"]', placement: 'right' },
    { key: 'aiNav', target: '[data-nav="ai"]', placement: 'right' },
    { key: 'account', target: '[data-tour="account"]', placement: 'right' },
  ],
  progress: [
    { key: 'overview', target: '[data-tour="progress-overview"]', placement: 'bottom' },
    { key: 'activity', target: '[data-tour="progress-activity"]', placement: 'bottom' },
    { key: 'ranking', target: '[data-tour="progress-ranking"]', placement: 'left' },
  ],
  album: [
    { key: 'albumProgress', target: '[data-tour="album-progress"]', placement: 'bottom' },
    { key: 'albumStickers', target: '[data-tour="album-stickers"]', placement: 'top' },
  ],
  community: [
    { key: 'communityTabs', target: '[data-tour="community-tabs"]', placement: 'bottom' },
    { key: 'communityContent', target: '[data-tour="community-content"]', placement: 'top' },
  ],
  ai: [
    { key: 'aiTools', target: '[data-tour="ai-tools"]', placement: 'bottom' },
    { key: 'aiPrivacy', target: '[data-tour="ai-privacy"]', placement: 'top' },
  ],
  profile: [
    { key: 'profilePhoto', target: '[data-tour="profile-photo"]', placement: 'bottom' },
    { key: 'profileAbout', target: '[data-tour="profile-about"]', placement: 'top' },
    { key: 'profileSettings', target: '[data-tour="profile-settings"]', placement: 'top' },
  ],
};
