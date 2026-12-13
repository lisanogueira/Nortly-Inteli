import { normalizePhone } from './phone';

it('keeps the digits with the Brazilian country code', () => {
  expect(normalizePhone('(11) 91234-5678')).toBe('+5511912345678');
  expect(normalizePhone('11912345678')).toBe('+5511912345678');
});

it('refuses numbers that are not a mobile with area code', () => {
  expect(normalizePhone('1191234567')).toBeNull();
  expect(normalizePhone('(11) 31234-5678')).toBeNull();
  expect(normalizePhone('(01) 91234-5678')).toBeNull();
  expect(normalizePhone('')).toBeNull();
  expect(normalizePhone('abc')).toBeNull();
});
