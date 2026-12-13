import { connectBodySchema } from './profile.dto';

it.each([
  ['Foo', 'Foo'],
  ['@Foo', 'Foo'],
  ['https://github.com/Foo/', 'Foo'],
  ['http://www.github.com/Foo', 'Foo'],
  ['github.com/foo', 'foo'],
  ['  foo-bar  ', 'foo-bar'],
])('normalizes %s to %s', (handle, login) => {
  expect(connectBodySchema.parse({ handle })).toEqual({ handle: login });
});

it.each(['', '@', 'a'.repeat(40), 'foo bar', 'github.com/foo/bar', 'foo_bar', '@@foo'])(
  'rejects %j',
  (handle) => {
    expect(connectBodySchema.safeParse({ handle }).success).toBe(false);
  },
);

it('rejects a missing handle', () => {
  expect(connectBodySchema.safeParse({}).success).toBe(false);
});
