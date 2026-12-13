import axios from 'axios';
import { toApiError } from '@/shared/lib/api-error';
import { adminEnv } from './env';
import { createIdempotencyKey } from './idempotency';

declare module 'axios' {
  interface AxiosRequestConfig {
    polling?: boolean;
    silentUnauthorized?: boolean;
    networkRetried?: boolean;
  }
}

let csrfToken: string | null = null;

export function setAdminCsrfToken(token: string | null): void {
  csrfToken = token;
}

export const adminHttp = axios.create({
  baseURL: adminEnv.apiMock ? '/__admin' : `${adminEnv.apiUrl}/admin`,
  withCredentials: true,
  timeout: 12000,
});

adminHttp.interceptors.request.use((config) => {
  const mutation = (config.method ?? 'get').toLowerCase() !== 'get';
  if (adminEnv.apiMock) {
    config.headers.set(
      'x-admin-scenario',
      window.sessionStorage.getItem('nortly-admin-scenario') ?? 'normal',
    );
    return config;
  }
  if (!config.polling) config.headers.set('x-admin-activity', '1');
  if (mutation) {
    if (csrfToken) config.headers.set('x-admin-csrf', csrfToken);
    if (!config.headers.has('Idempotency-Key')) {
      config.headers.set('Idempotency-Key', createIdempotencyKey());
    }
  }
  return config;
});

adminHttp.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    const config = axios.isAxiosError(error) ? error.config : undefined;
    const mutation = (config?.method ?? 'get').toLowerCase() !== 'get';
    if (config && mutation && apiError.status === 0 && !config.networkRetried) {
      return adminHttp.request({ ...config, networkRetried: true });
    }
    if (apiError.status === 401 && !config?.silentUnauthorized)
      window.dispatchEvent(new Event('nortly-admin-session-expired'));
    return Promise.reject(apiError);
  },
);
