import { Prisma } from './generated/prisma/client';
import { retryOnUniqueViolation } from './retry-unique-violation';

function uniqueViolation(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('duplicate', {
    code: 'P2002',
    clientVersion: 'test',
  });
}

it('runs the operation once when it succeeds', async () => {
  const operation = vi.fn().mockResolvedValue('ok');
  await expect(retryOnUniqueViolation(operation)).resolves.toBe('ok');
  expect(operation).toHaveBeenCalledTimes(1);
});

it('retries once after a unique violation', async () => {
  const operation = vi.fn().mockRejectedValueOnce(uniqueViolation()).mockResolvedValue('ok');
  await expect(retryOnUniqueViolation(operation)).resolves.toBe('ok');
  expect(operation).toHaveBeenCalledTimes(2);
});

it('gives up after the second unique violation', async () => {
  const operation = vi.fn().mockRejectedValue(uniqueViolation());
  await expect(retryOnUniqueViolation(operation)).rejects.toBeInstanceOf(
    Prisma.PrismaClientKnownRequestError,
  );
  expect(operation).toHaveBeenCalledTimes(2);
});

it('does not retry other errors', async () => {
  const operation = vi.fn().mockRejectedValue(new Error('boom'));
  await expect(retryOnUniqueViolation(operation)).rejects.toThrow('boom');
  expect(operation).toHaveBeenCalledTimes(1);
});
