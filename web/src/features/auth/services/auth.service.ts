import { http } from '@/shared/lib/http';
import type {
  ForgotPasswordInput,
  LoginInput,
  OAuthProvider,
  ResetPasswordInput,
  User,
} from '../interfaces/user.interface';
import { userResponseSchema } from '../schemas/user.schema';
import { env } from '@/shared/lib/env';

export const authService = {
  async me(): Promise<User> {
    const { data } = await http.get<unknown>('/auth/me');
    return userResponseSchema.parse(data).user;
  },
  async login(input: LoginInput): Promise<User> {
    const { data } = await http.post<unknown>('/auth/login', input);
    return userResponseSchema.parse(data).user;
  },
  beginOAuth(provider: OAuthProvider): void {
    const url = new URL(`${env.apiUrl}/auth/oauth/${provider}/start`, window.location.origin);
    window.location.assign(url.toString());
  },
  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    await http.post('/auth/password/forgot', input);
  },
  async resetPassword(input: ResetPasswordInput): Promise<void> {
    await http.post('/auth/password/reset', input);
  },
  async logout(): Promise<void> {
    await http.post('/auth/logout');
  },
};
