export type OAuthProvider = 'google' | 'github';
export type AuthProviderKind = 'email' | OAuthProvider;
export type PlanTier = 'free' | 'paid';

export interface User {
  id: string;
  name: string;
  email: string;
  provider: AuthProviderKind;
  onboardingCompleted: boolean;
  plan: PlanTier;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}
