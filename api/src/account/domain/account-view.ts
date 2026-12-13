export interface AccountView {
  name: string;
  email: string;
  phone: string | null;
  provider: 'email' | 'google' | 'github';
  passwordChangedAt: string | null;
  blocked: { id: string; name: string }[];
  savedResults: { resume: number; interview: number };
}
