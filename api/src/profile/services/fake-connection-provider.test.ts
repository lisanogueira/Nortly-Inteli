import { FakeConnectionProvider } from './fake-connection-provider';

const user = { id: 'x', name: 'Júlia Prado' };

it('derives a linkedin address from the name without accents', async () => {
  expect(await new FakeConnectionProvider({ NODE_ENV: 'test' }).connect('linkedin', user)).toBe(
    'linkedin.com/in/julia-prado',
  );
});

it('derives a github handle from the name', async () => {
  expect(await new FakeConnectionProvider({ NODE_ENV: 'test' }).connect('github', user)).toBe(
    '@julia-prado',
  );
});

it('is available outside production and unavailable in production', () => {
  expect(new FakeConnectionProvider({ NODE_ENV: 'development' }).availableFor()).toBe(true);
  expect(new FakeConnectionProvider({ NODE_ENV: 'production' }).availableFor()).toBe(false);
});

it('uses the typed github handle when given', async () => {
  expect(
    await new FakeConnectionProvider({ NODE_ENV: 'test' }).connect('github', user, 'octo'),
  ).toBe('@octo');
});
