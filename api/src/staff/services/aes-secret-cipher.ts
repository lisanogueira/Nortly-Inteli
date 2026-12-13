import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../../config/env';
import type { SecretCipher } from '../interfaces/secret-cipher';

const algorithm = 'aes-256-gcm';
const ivBytes = 12;
const tagBytes = 16;

export type SecretCipherEnv = Pick<Env, 'NODE_ENV' | 'JWT_SECRET' | 'ADMIN_MFA_ENCRYPTION_KEY'>;

function keyFrom(env: SecretCipherEnv): Buffer {
  if (env.ADMIN_MFA_ENCRYPTION_KEY !== undefined) {
    return Buffer.from(env.ADMIN_MFA_ENCRYPTION_KEY, 'hex');
  }
  if (env.NODE_ENV === 'production') {
    throw new Error('ADMIN_MFA_ENCRYPTION_KEY is required in production');
  }
  return createHash('sha256').update(`nortly-admin-mfa-dev:${env.JWT_SECRET}`).digest();
}

function invalidCiphertext(): never {
  throw new Error('invalid_ciphertext');
}

@Injectable()
export class AesSecretCipher implements SecretCipher {
  private readonly key: Buffer;

  constructor(@Inject(ENV) env: SecretCipherEnv) {
    this.key = keyFrom(env);
  }

  encrypt(plain: string): string {
    const iv = randomBytes(ivBytes);
    const cipher = createCipheriv(algorithm, this.key, iv, { authTagLength: tagBytes });
    const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), body].map((part) => part.toString('base64url')).join('.');
  }

  decrypt(payload: string): string {
    const parts = payload.split('.');
    if (parts.length !== 3) invalidCiphertext();
    const [iv, tag, body] = parts.map((part) => Buffer.from(part, 'base64url'));
    if (!iv || !tag || !body || iv.length !== ivBytes || tag.length !== tagBytes) {
      invalidCiphertext();
    }
    const decipher = createDecipheriv(algorithm, this.key, iv, { authTagLength: tagBytes });
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
  }
}
