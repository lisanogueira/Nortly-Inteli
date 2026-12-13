import { Inject, Injectable } from '@nestjs/common';
import { errors, jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import { ENV, type Env } from '../../config/env';
import type { AccessClaims, TokenSigner, VerifiedClaims } from '../interfaces/token-signer';

const algorithm = 'HS256';

const payloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(['user', 'admin']),
  iat: z.number().int(),
});

@Injectable()
export class JoseTokenSigner implements TokenSigner {
  private readonly key: Uint8Array;

  constructor(@Inject(ENV) env: Pick<Env, 'JWT_SECRET'>) {
    this.key = new TextEncoder().encode(env.JWT_SECRET);
  }

  sign(claims: AccessClaims, ttlSeconds: number, now: Date): Promise<string> {
    const issuedAt = Math.floor(now.getTime() / 1000);
    return new SignJWT({ role: claims.role })
      .setProtectedHeader({ alg: algorithm, typ: 'JWT' })
      .setSubject(claims.sub)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + ttlSeconds)
      .sign(this.key);
  }

  async verify(token: string): Promise<VerifiedClaims | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, { algorithms: [algorithm] });
      const parsed = payloadSchema.safeParse(payload);
      if (!parsed.success) return null;
      return { sub: parsed.data.sub, role: parsed.data.role, issuedAt: parsed.data.iat };
    } catch (error) {
      if (error instanceof errors.JOSEError) return null;
      throw error;
    }
  }
}
