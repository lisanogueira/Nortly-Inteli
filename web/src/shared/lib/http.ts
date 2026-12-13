import axios from 'axios';
import { toApiError, type ApiError } from './api-error';
import { env } from './env';

let unauthorizedHandler: () => void = () => undefined;

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

let onboardingRequiredHandler: () => void = () => undefined;

export function setOnboardingRequiredHandler(handler: () => void): void {
  onboardingRequiredHandler = handler;
}

export interface AccountBlock {
  reason: 'suspended' | 'banned';
  until: string | null;
}

let accountBlockedHandler: (block: AccountBlock) => void = () => undefined;

export function setAccountBlockedHandler(handler: (block: AccountBlock) => void): void {
  accountBlockedHandler = handler;
}

function accountBlockOf(error: ApiError): AccountBlock | null {
  if (error.status !== 403) return null;
  if (error.code === 'account_banned') return { reason: 'banned', until: null };
  if (error.code !== 'account_suspended') return null;
  const until =
    typeof error.details === 'object' && error.details !== null && 'until' in error.details
      ? error.details.until
      : null;
  return { reason: 'suspended', until: typeof until === 'string' ? until : null };
}

export const http = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

declare module 'axios' {
  interface AxiosRequestConfig {
    sessionRetried?: boolean;
  }
}

const unrefreshableUrls = [
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/password/',
  '/auth/oauth/',
  '/onboarding/register',
];
let refreshing: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  refreshing ??= http
    .post('/auth/refresh')
    .then(() => undefined)
    .catch((error: unknown) => {
      if (toApiError(error).status === 401) unauthorizedHandler();
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

function canRefresh(url: string | undefined): boolean {
  return !unrefreshableUrls.some((prefix) => url?.startsWith(prefix));
}

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const apiError = toApiError(error);
    const block = accountBlockOf(apiError);
    if (block) {
      accountBlockedHandler(block);
      return Promise.reject(apiError);
    }
    if (apiError.status === 409 && apiError.code === 'onboarding_required') {
      onboardingRequiredHandler();
      return Promise.reject(apiError);
    }
    if (apiError.status !== 401) return Promise.reject(apiError);
    const config = axios.isAxiosError(error) ? error.config : undefined;
    if (config?.url === '/auth/refresh') return Promise.reject(apiError);
    if (!config || config.sessionRetried || !canRefresh(config.url)) {
      unauthorizedHandler();
      return Promise.reject(apiError);
    }
    try {
      await refreshSession();
    } catch {
      return Promise.reject(apiError);
    }
    return http.request({ ...config, sessionRetried: true });
  },
);
