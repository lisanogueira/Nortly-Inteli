import { userListQuerySchema } from './admin-user.dto';

it('rejects a search shorter than three characters after trimming', () => {
  expect(userListQuerySchema.safeParse({ q: 'an' }).success).toBe(false);
  expect(userListQuerySchema.safeParse({ q: '  an ' }).success).toBe(false);
  expect(userListQuerySchema.safeParse({ q: '' }).success).toBe(false);
});

it('accepts a missing search, three characters and the status filter', () => {
  expect(userListQuerySchema.safeParse({}).success).toBe(true);
  expect(userListQuerySchema.parse({ q: ' ana ' }).q).toBe('ana');
  expect(userListQuerySchema.safeParse({ status: 'banned' }).success).toBe(true);
  expect(userListQuerySchema.safeParse({ status: 'nope' }).success).toBe(false);
});

it('bounds the page size between one and fifty with twenty as default', () => {
  expect(userListQuerySchema.parse({}).limit).toBe(20);
  expect(userListQuerySchema.safeParse({ limit: '0' }).success).toBe(false);
  expect(userListQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
});
