import type { PasswordHasher } from '../../src/auth/interfaces/password-hasher';

const prefix = 'hashed:';

export class FakePasswordHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return Promise.resolve(`${prefix}${plain}`);
  }

  verify(hash: string, plain: string): Promise<boolean> {
    return Promise.resolve(hash === `${prefix}${plain}`);
  }
}
