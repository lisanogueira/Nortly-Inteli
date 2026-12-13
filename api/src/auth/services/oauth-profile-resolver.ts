import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';
import { UnauthorizedError } from '../../common/app-error';
import type { OAuthProfile, OAuthProviderName } from '../interfaces/oauth-provider';

export interface OAuthProviderConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

interface OAuthAttemptState {
  state: string;
  nonce: string;
  verifier: string;
}

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

function failOAuth(): never {
  throw new UnauthorizedError('oauth_failed', 'Social sign in failed');
}

async function responseJson(response: Response): Promise<Record<string, unknown>> {
  if (!response.ok) return failOAuth();
  const parsed: unknown = await response.json().catch(() => null);
  const result = z.record(z.string(), z.unknown()).safeParse(parsed);
  if (!result.success) return failOAuth();
  return result.data;
}

async function googleProfile(
  config: OAuthProviderConfig,
  code: string,
  attempt: OAuthAttemptState,
): Promise<OAuthProfile> {
  const tokens = await responseJson(
    await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: attempt.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    }),
  );
  const idToken = z.string().safeParse(tokens['id_token']);
  if (!idToken.success) return failOAuth();
  const { payload } = await jwtVerify(idToken.data, googleKeys, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: config.clientId,
  }).catch(() => failOAuth());
  if (payload['nonce'] !== attempt.nonce || payload['email_verified'] !== true) return failOAuth();
  const profile = z
    .object({ sub: z.string().min(1), email: z.email(), name: z.string().min(1) })
    .safeParse(payload);
  if (!profile.success) return failOAuth();
  return { subject: profile.data.sub, email: profile.data.email, name: profile.data.name };
}

async function githubProfile(
  config: OAuthProviderConfig,
  code: string,
  attempt: OAuthAttemptState,
): Promise<OAuthProfile> {
  const token = await responseJson(
    await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.redirectUri,
        code_verifier: attempt.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    }),
  );
  const accessToken = z.string().min(1).safeParse(token['access_token']);
  if (!accessToken.success) return failOAuth();
  const headers = {
    authorization: `Bearer ${accessToken.data}`,
    accept: 'application/vnd.github+json',
  };
  const [user, emails] = await Promise.all([
    fetch('https://api.github.com/user', { headers, signal: AbortSignal.timeout(10_000) }).then(
      responseJson,
    ),
    fetch('https://api.github.com/user/emails', {
      headers,
      signal: AbortSignal.timeout(10_000),
    }).then(async (response) => {
      if (!response.ok) return failOAuth();
      const parsed: unknown = await response.json().catch(() => null);
      const result = z
        .array(z.object({ email: z.email(), primary: z.boolean(), verified: z.boolean() }))
        .safeParse(parsed);
      if (!result.success) return failOAuth();
      return result.data;
    }),
  ]);
  const profile = z
    .object({
      id: z.number().int().positive(),
      login: z.string().min(1),
      name: z.string().nullable(),
    })
    .safeParse(user);
  const email = emails.find((entry) => entry.primary && entry.verified)?.email;
  if (!profile.success || !email) return failOAuth();
  return { subject: String(profile.data.id), email, name: profile.data.name ?? profile.data.login };
}

export function resolveOAuthProfile(
  provider: OAuthProviderName,
  config: OAuthProviderConfig,
  code: string,
  attempt: OAuthAttemptState,
): Promise<OAuthProfile> {
  return provider === 'google'
    ? googleProfile(config, code, attempt)
    : githubProfile(config, code, attempt);
}
