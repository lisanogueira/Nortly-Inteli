import { hashToken, isId, newId, newToken } from './ids';

it('creates lowercase ULIDs', () => {
  const id = newId();
  expect(id).toMatch(/^[0-9a-hjkmnp-tv-z]{26}$/);
  expect(newId()).not.toBe(id);
});

it('accepts only 26 lowercase alphanumeric characters as an id', () => {
  expect(isId(newId())).toBe(true);
  expect(isId('ghost')).toBe(false);
  expect(isId(newId().toUpperCase())).toBe(false);
  expect(isId(`${newId().slice(0, 25)};`)).toBe(false);
  expect(isId(`${newId()}0`)).toBe(false);
});

it('creates 32-byte base64url tokens', () => {
  const token = newToken();
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(newToken()).not.toBe(token);
});

it('hashes tokens with sha256 hex', () => {
  expect(hashToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
