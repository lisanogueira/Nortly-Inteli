export type UserViewProvider = 'email' | 'google' | 'github';

export interface UserViewSource {
  id: string;
  name: string;
  email: string;
  provider: UserViewProvider;
  onboardingCompletedAt: Date | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  provider: UserViewProvider;
  onboardingCompleted: boolean;
  plan: 'free' | 'paid';
}

export function toUser(record: UserViewSource, plan: 'free' | 'paid'): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    provider: record.provider,
    onboardingCompleted: record.onboardingCompletedAt !== null,
    plan,
  };
}
