import { parseFounderArgs } from './seed-staff';

it('parses a bootstrap with a normalized e-mail', () => {
  expect(parseFounderArgs(['--email', ' Ana@Nortly.dev ', '--name', ' Ana '])).toEqual({
    email: 'ana@nortly.dev',
    name: 'Ana',
    resetMfa: false,
  });
});

it('parses a reset without a name', () => {
  expect(parseFounderArgs(['--email', 'ana@nortly.dev', '--reset-mfa'])).toEqual({
    email: 'ana@nortly.dev',
    name: null,
    resetMfa: true,
  });
});

it('requires an e-mail, and a name unless resetting', () => {
  expect(() => parseFounderArgs(['--name', 'Ana'])).toThrow(/Usage/);
  expect(() => parseFounderArgs(['--email', 'ana@nortly.dev'])).toThrow(/Usage/);
});

it('rejects unknown options', () => {
  expect(() => parseFounderArgs(['--email', 'a@b.dev', '--role', 'founder'])).toThrow();
});
