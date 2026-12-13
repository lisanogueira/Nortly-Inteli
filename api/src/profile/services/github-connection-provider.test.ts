import type { GithubFetcher } from '../interfaces/github-fetcher';
import { GithubConnectionProvider } from './github-connection-provider';

const user = { id: 'u1', name: 'Júlia Prado' };

function respond(status: number, body: unknown): GithubFetcher {
  return () => Promise.resolve(new Response(JSON.stringify(body), { status }));
}

function connect(fetcher: GithubFetcher, handle = 'foo'): Promise<string> {
  return new GithubConnectionProvider(fetcher).connect('github', user, handle);
}

it('stores the canonical login from the response with an at sign', async () => {
  await expect(connect(respond(200, { login: 'Foo-Bar', id: 1 }), 'foo-bar')).resolves.toBe(
    '@Foo-Bar',
  );
});

it('calls the public users endpoint with the expected headers and a timeout', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher: GithubFetcher = (url, init) => {
    calls.push({ url, init });
    return Promise.resolve(new Response(JSON.stringify({ login: 'foo' }), { status: 200 }));
  };
  await connect(fetcher, 'foo');
  expect(calls).toHaveLength(1);
  expect(calls[0]?.url).toBe('https://api.github.com/users/foo');
  expect(calls[0]?.init.headers).toEqual({
    'User-Agent': 'nortly-api',
    Accept: 'application/vnd.github+json',
  });
  expect(calls[0]?.init.signal).toBeInstanceOf(AbortSignal);
});

it('answers 422 github_user_not_found on 404', async () => {
  await expect(connect(respond(404, { message: 'Not Found' }))).rejects.toMatchObject({
    status: 422,
    code: 'github_user_not_found',
  });
});

it.each([403, 429, 500, 502])('answers 503 connections_unavailable on status %i', async (code) => {
  await expect(connect(respond(code, {}))).rejects.toMatchObject({
    status: 503,
    code: 'connections_unavailable',
  });
});

it('answers 503 on a network failure', async () => {
  const fetcher: GithubFetcher = () => Promise.reject(new TypeError('fetch failed'));
  await expect(connect(fetcher)).rejects.toMatchObject({
    status: 503,
    code: 'connections_unavailable',
  });
});

it('answers 503 on a timeout', async () => {
  const fetcher: GithubFetcher = () =>
    Promise.reject(new DOMException('The operation timed out', 'TimeoutError'));
  await expect(connect(fetcher)).rejects.toMatchObject({
    status: 503,
    code: 'connections_unavailable',
  });
});

it.each([{ nope: true }, { login: '' }, { login: 7 }, null])(
  'answers 503 when the body fails parsing: %j',
  async (body) => {
    await expect(connect(respond(200, body))).rejects.toMatchObject({
      status: 503,
      code: 'connections_unavailable',
    });
  },
);

it('answers 503 when the body is not json', async () => {
  const fetcher: GithubFetcher = () => Promise.resolve(new Response('<html>', { status: 200 }));
  await expect(connect(fetcher)).rejects.toMatchObject({
    status: 503,
    code: 'connections_unavailable',
  });
});

it('is available only for github', () => {
  const provider = new GithubConnectionProvider(respond(200, {}));
  expect(provider.availableFor('github')).toBe(true);
  expect(provider.availableFor('linkedin')).toBe(false);
});

it('refuses a github connection without a handle', async () => {
  await expect(
    new GithubConnectionProvider(respond(200, { login: 'foo' })).connect('github', user),
  ).rejects.toMatchObject({ status: 503, code: 'connections_unavailable' });
});
