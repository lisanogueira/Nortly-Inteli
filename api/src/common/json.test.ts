import { jsonValueSchema, toJsonValue } from './json';

it('turns a value into its JSON form', () => {
  const at = new Date('2026-10-24T12:00:00.000Z');
  expect(
    toJsonValue({ at, skipped: undefined, list: [1, 'a', null], nested: { ok: true } }),
  ).toEqual({ at: '2026-10-24T12:00:00.000Z', list: [1, 'a', null], nested: { ok: true } });
});

it('maps undefined to null', () => {
  expect(toJsonValue(undefined)).toBeNull();
});

it('accepts only JSON values', () => {
  expect(jsonValueSchema.safeParse({ a: [1, { b: 'c' }] }).success).toBe(true);
  expect(jsonValueSchema.safeParse({ a: () => 1 }).success).toBe(false);
});
