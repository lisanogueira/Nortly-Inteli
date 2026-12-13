import type {
  AccessClaims,
  TokenSigner,
  VerifiedClaims,
} from '../../src/auth/interfaces/token-signer';

export class FakeTokenSigner implements TokenSigner {
  private readonly issued = new Map<string, VerifiedClaims>();

  lastIssuedAt: Date | null = null;

  sign(claims: AccessClaims, ttlSeconds: number, now: Date): Promise<string> {
    this.lastIssuedAt = now;
    const token = Buffer.from(JSON.stringify({ ...claims, ttlSeconds })).toString('base64url');
    this.issued.set(token, { ...claims, issuedAt: Math.floor(now.getTime() / 1000) });
    return Promise.resolve(token);
  }

  verify(token: string): Promise<VerifiedClaims | null> {
    return Promise.resolve(this.issued.get(token) ?? null);
  }
}
