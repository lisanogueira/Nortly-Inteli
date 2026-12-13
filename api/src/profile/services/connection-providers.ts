import type { Env } from '../../config/env';
import type { ConnectionProvider } from '../interfaces/connection-provider';
import type { GithubFetcher } from '../interfaces/github-fetcher';
import { FakeConnectionProvider } from './fake-connection-provider';
import { GithubConnectionProvider } from './github-connection-provider';
import { KindConnectionProvider } from './kind-connection-provider';

export function createConnectionProvider(
  env: Pick<Env, 'NODE_ENV'>,
  fetcher: GithubFetcher,
): ConnectionProvider {
  return new KindConnectionProvider({
    github: new GithubConnectionProvider(fetcher),
    linkedin: new FakeConnectionProvider(env),
  });
}
