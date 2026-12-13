import { createContext, use } from 'react';
import type { AdminSession } from '../interfaces/session.interface';
export interface SessionContextValue {
  session: AdminSession | null;
  pending: boolean;
  failed: boolean;
  refresh: () => void;
  signOut: () => void;
}
export const SessionContext = createContext<SessionContextValue | null>(null);
export function useAdminSession() {
  const value = use(SessionContext);
  if (!value) throw new Error('AdminSessionProvider required');
  return value;
}
