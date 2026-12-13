import type { ProfileOverview } from '../interfaces/profile.interface';
import { useAboutForm } from './use-about-form';
import { useAvatarUpload } from './use-avatar-upload';
import { useConnections } from './use-connections';

export function useProfileView(profile: ProfileOverview) {
  return {
    about: useAboutForm(profile),
    connections: useConnections(),
    avatar: useAvatarUpload(),
  };
}
