import type { Role } from '../../common/principal';

export interface AccessClaims {
  sub: string;
  role: Role;
}

export interface VerifiedClaims extends AccessClaims {
  issuedAt: number;
}

export interface TokenSigner {
  sign(claims: AccessClaims, ttlSeconds: number, now: Date): Promise<string>;
  verify(token: string): Promise<VerifiedClaims | null>;
}

export const TOKEN_SIGNER = Symbol('TOKEN_SIGNER');
