import { dummyPasswordHash } from '../domain/dummy-password-hash';
import { Argon2PasswordHasher } from './argon2-password-hasher';

const hasher = new Argon2PasswordHasher();

it('hashes with argon2id and verifies the right password only', async () => {
  const hash = await hasher.hash('nortly123');
  expect(hash).toMatch(/^\$argon2id\$/);
  await expect(hasher.verify(hash, 'nortly123')).resolves.toBe(true);
  await expect(hasher.verify(hash, 'wrong')).resolves.toBe(false);
});

it('uses the same parameters as the dummy hash so unknown emails cost the same', async () => {
  const hash = await hasher.hash('nortly123');
  const parameters = (value: string) => value.split('$').slice(1, 4).join('$');
  expect(parameters(hash)).toBe(parameters(dummyPasswordHash));
  await expect(hasher.verify(dummyPasswordHash, 'nortly123')).resolves.toBe(false);
});

it('answers false for a malformed hash', async () => {
  await expect(hasher.verify('not-a-hash', 'nortly123')).resolves.toBe(false);
});
