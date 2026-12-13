import { assertSeedAllowed } from './seed-guard';

const local = 'postgres://postgres:postgres@127.0.0.1:5432/nortly';
const remote = 'postgres://u:p@nortly.abc.us-east-1.rds.amazonaws.com:5432/nortly';

it('refuses to seed in production', () => {
  expect(() => {
    assertSeedAllowed({ nodeEnv: 'production', databaseUrl: local });
  }).toThrow(/production/);
});

it('allows development and an unset environment on a local database', () => {
  expect(() => {
    assertSeedAllowed({ nodeEnv: 'development', databaseUrl: local });
    assertSeedAllowed({ nodeEnv: undefined, databaseUrl: 'postgres://u:p@localhost/nortly' });
  }).not.toThrow();
});

it('refuses a remote database', () => {
  expect(() => {
    assertSeedAllowed({ nodeEnv: undefined, databaseUrl: remote });
  }).toThrow(/remote/);
});

it('allows a remote database only with the explicit override', () => {
  expect(() => {
    assertSeedAllowed({ nodeEnv: 'development', databaseUrl: remote, allowRemote: true });
  }).not.toThrow();
});

it('never allows production, even with the override', () => {
  expect(() => {
    assertSeedAllowed({ nodeEnv: 'production', databaseUrl: remote, allowRemote: true });
  }).toThrow(/production/);
});

it('refuses an unparseable database url', () => {
  expect(() => {
    assertSeedAllowed({ nodeEnv: 'development', databaseUrl: 'not a url' });
  }).toThrow();
});
