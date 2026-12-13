import { http } from '@/shared/lib/http';
import type {
  AccountInfo,
  DeleteAccountInput,
  SavedResultKind,
} from '../interfaces/account.interface';
import type {
  NotificationCenter,
  NotificationPreferences,
  NotificationPreferencesPatch,
} from '../interfaces/notifications.interface';
import type {
  AboutInput,
  ConnectInput,
  ConnectionProvider,
  PrivacySettings,
  ProfileConnections,
  ProfileOverview,
  StickerShelf,
} from '../interfaces/profile.interface';
import { accountInfoSchema } from '../schemas/account.schema';
import {
  notificationCenterSchema,
  notificationPreferencesSchema,
} from '../schemas/notifications.schema';
import {
  avatarSchema,
  connectionsSchema,
  privacySettingsSchema,
  profileOverviewSchema,
  stickerShelfSchema,
} from '../schemas/profile.schema';

export const profileService = {
  async overview(): Promise<ProfileOverview> {
    const { data } = await http.get<unknown>('/profile');
    return profileOverviewSchema.parse(data);
  },
  async updatePrivacy(patch: Partial<PrivacySettings>): Promise<PrivacySettings> {
    const { data } = await http.patch<unknown>('/profile/privacy', patch);
    return privacySettingsSchema.parse(data);
  },
  async stickers(): Promise<StickerShelf> {
    const { data } = await http.get<unknown>('/album');
    return stickerShelfSchema.parse(data);
  },
  async updateAbout(input: AboutInput): Promise<ProfileOverview> {
    const { data } = await http.patch<unknown>('/profile/about', input);
    return profileOverviewSchema.parse(data);
  },
  async updateAvatar(image: string): Promise<string | null> {
    const { data } = await http.put<unknown>('/profile/avatar', { image });
    return avatarSchema.parse(data).avatarUrl;
  },
  async removeAvatar(): Promise<string | null> {
    const { data } = await http.delete<unknown>('/profile/avatar');
    return avatarSchema.parse(data).avatarUrl;
  },
  async connect(provider: ConnectionProvider, input?: ConnectInput): Promise<ProfileConnections> {
    const { data } = await http.post<unknown>(`/profile/connections/${provider}`, input);
    return connectionsSchema.parse(data);
  },
  async disconnect(provider: ConnectionProvider): Promise<ProfileConnections> {
    const { data } = await http.delete<unknown>(`/profile/connections/${provider}`);
    return connectionsSchema.parse(data);
  },
  async preferences(): Promise<NotificationPreferences> {
    const { data } = await http.get<unknown>('/notifications/preferences');
    return notificationPreferencesSchema.parse(data);
  },
  async updatePreferences(patch: NotificationPreferencesPatch): Promise<NotificationPreferences> {
    const { data } = await http.patch<unknown>('/notifications/preferences', patch);
    return notificationPreferencesSchema.parse(data);
  },
  async notifications(): Promise<NotificationCenter> {
    const { data } = await http.get<unknown>('/notifications');
    return notificationCenterSchema.parse(data);
  },
  async markRead(id: string): Promise<NotificationCenter> {
    const { data } = await http.post<unknown>(`/notifications/${id}/read`);
    return notificationCenterSchema.parse(data);
  },
  async account(): Promise<AccountInfo> {
    const { data } = await http.get<unknown>('/account');
    return accountInfoSchema.parse(data);
  },
  async unblock(personId: string): Promise<AccountInfo> {
    const { data } = await http.delete<unknown>(`/account/blocks/${personId}`);
    return accountInfoSchema.parse(data);
  },
  async clearSavedResults(kind: SavedResultKind): Promise<AccountInfo> {
    const { data } = await http.delete<unknown>(`/account/saved-results/${kind}`);
    return accountInfoSchema.parse(data);
  },
  async sendPasswordReset(): Promise<void> {
    await http.post('/account/password-reset');
  },
  async deleteAccount(input: DeleteAccountInput): Promise<void> {
    await http.delete('/account', { data: input });
  },
};
