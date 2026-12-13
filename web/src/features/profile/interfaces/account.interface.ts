import type { User } from '@/features/auth';

export type SavedResultKind = 'resume' | 'interview';

export type SavedResults = Record<SavedResultKind, number>;

export interface BlockedPerson {
  id: string;
  name: string;
}

export interface AccountInfo {
  name: string;
  email: string;
  phone: string | null;
  provider: User['provider'];
  passwordChangedAt: string | null;
  blocked: BlockedPerson[];
  savedResults: SavedResults;
}

export interface DeleteAccountInput {
  confirmation: string;
}
