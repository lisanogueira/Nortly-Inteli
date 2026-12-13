export type Role = 'user' | 'admin';

export interface Principal {
  userId: string;
  role: Role;
}
