export const privacyKeys = [
  'showAvatar',
  'showCareer',
  'showJobTitle',
  'showLevelStreak',
  'showStickers',
  'showLinkedin',
  'showGithub',
  'showRanking',
] as const;

export type PrivacyKey = (typeof privacyKeys)[number];
export type PrivacySettings = Record<PrivacyKey, boolean>;

export const defaultPrivacy: PrivacySettings = {
  showAvatar: true,
  showCareer: true,
  showJobTitle: true,
  showLevelStreak: true,
  showStickers: true,
  showLinkedin: true,
  showGithub: true,
  showRanking: false,
};

export interface IdentityFacts {
  id: string;
  name: string;
  careerId: string | null;
  avatarKey: string | null;
  privacy: PrivacySettings;
}

export interface PublicIdentity {
  id: string;
  name: string;
  careerId: string | null;
  avatarUrl: string | null;
  profileVisible: boolean;
}

export function publicIdentity(
  facts: IdentityFacts,
  viewerId: string,
  avatarUrlOf: (key: string) => string,
): PublicIdentity {
  const isOwner = facts.id === viewerId;
  const profileVisible = isOwner || facts.privacy.showAvatar;
  return {
    id: facts.id,
    name: facts.name,
    careerId: isOwner || facts.privacy.showCareer ? facts.careerId : null,
    avatarUrl: profileVisible && facts.avatarKey ? avatarUrlOf(facts.avatarKey) : null,
    profileVisible,
  };
}

export function definedPrivacy(
  patch: Partial<Record<PrivacyKey, boolean | undefined>>,
): Partial<PrivacySettings> {
  const defined: Partial<PrivacySettings> = {};
  for (const key of privacyKeys) {
    const value = patch[key];
    if (value !== undefined) defined[key] = value;
  }
  return defined;
}
