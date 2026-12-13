export interface SecretCipher {
  encrypt(plain: string): string;
  decrypt(payload: string): string;
}

export const SECRET_CIPHER = Symbol('SECRET_CIPHER');
