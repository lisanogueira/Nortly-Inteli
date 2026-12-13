import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AppError, UnprocessableError } from '../../common/app-error';
import type { ConnectionKind, ConnectionProvider } from '../interfaces/connection-provider';
import { GITHUB_FETCHER, type GithubFetcher } from '../interfaces/github-fetcher';

const usersEndpoint = 'https://api.github.com/users/';
const timeoutMs = 5000;
const githubUserSchema = z.object({ login: z.string().min(1) });

function unavailable(): AppError {
  return new AppError(503, 'connections_unavailable', 'Account connections are not available');
}

@Injectable()
export class GithubConnectionProvider implements ConnectionProvider {
  constructor(@Inject(GITHUB_FETCHER) private readonly fetcher: GithubFetcher) {}

  availableFor(kind: ConnectionKind): boolean {
    return kind === 'github';
  }

  async connect(
    _kind: ConnectionKind,
    _user: { id: string; name: string },
    handle?: string,
  ): Promise<string> {
    if (!handle) throw unavailable();
    const response = await this.fetcher(`${usersEndpoint}${encodeURIComponent(handle)}`, {
      headers: { 'User-Agent': 'nortly-api', Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(timeoutMs),
    }).catch(() => {
      throw unavailable();
    });
    if (response.status === 404) {
      throw new UnprocessableError('github_user_not_found', 'GitHub user not found');
    }
    if (response.status !== 200) throw unavailable();
    const body = await response.json().catch(() => null);
    const parsed = githubUserSchema.safeParse(body);
    if (!parsed.success) throw unavailable();
    return `@${parsed.data.login}`;
  }
}
