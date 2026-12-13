import type { GithubFetcher } from '../interfaces/github-fetcher';
import { createConnectionProvider } from './connection-providers';

const user = { id: 'u1', name: 'Júlia Prado' };
const fetcher: GithubFetcher = () =>
  Promise.resolve(new Response(JSON.stringify({ login: 'Real' }), { status: 200 }));

it.each(['development', 'test', 'production'] as const)(
  'uses real github in %s',
  async (NODE_ENV) => {
    const provider = createConnectionProvider({ NODE_ENV }, fetcher);
    expect(provider.availableFor('github')).toBe(true);
    await expect(provider.connect('github', user, 'real')).resolves.toBe('@Real');
  },
);

it.each(['development', 'test'] as const)('uses the fake linkedin in %s', async (NODE_ENV) => {
  const provider = createConnectionProvider({ NODE_ENV }, fetcher);
  expect(provider.availableFor('linkedin')).toBe(true);
  await expect(provider.connect('linkedin', user)).resolves.toBe('linkedin.com/in/julia-prado');
});

it('keeps linkedin unavailable in production', () => {
  expect(
    createConnectionProvider({ NODE_ENV: 'production' }, fetcher).availableFor('linkedin'),
  ).toBe(false);
});
