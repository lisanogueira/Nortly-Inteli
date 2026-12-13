export type OAuthProviderName = 'google' | 'github';

export interface OAuthProfile {
  subject: string;
  email: string;
  name: string;
}
