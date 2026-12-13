import type { Response } from 'supertest';

export interface ParsedCookie {
  value: string;
  httpOnly: boolean;
  sameSite?: string;
  path?: string;
  maxAge?: number;
}

function setCookieHeaders(res: Response): string[] {
  const raw: unknown = res.headers['set-cookie'];
  if (typeof raw === 'string') return [raw];
  if (!Array.isArray(raw)) return [];
  return raw.filter((value): value is string => typeof value === 'string');
}

function parseOne(header: string): [string, ParsedCookie] {
  const [pair = '', ...attributes] = header.split(';').map((part) => part.trim());
  const separator = pair.indexOf('=');
  const name = pair.slice(0, separator);
  const cookie: ParsedCookie = { value: pair.slice(separator + 1), httpOnly: false };
  for (const attribute of attributes) {
    const [key = '', value = ''] = attribute.split('=');
    switch (key.toLowerCase()) {
      case 'httponly':
        cookie.httpOnly = true;
        break;
      case 'samesite':
        cookie.sameSite = value;
        break;
      case 'path':
        cookie.path = value;
        break;
      case 'max-age':
        cookie.maxAge = Number(value);
        break;
    }
  }
  return [name, cookie];
}

export function parseSetCookie(res: Response): Record<string, ParsedCookie> {
  return Object.fromEntries(setCookieHeaders(res).map(parseOne));
}

export function cookieHeader(res: Response): string {
  return Object.entries(parseSetCookie(res))
    .filter(([, cookie]) => (cookie.maxAge ?? 0) > 0)
    .map(([name, cookie]) => `${name}=${cookie.value}`)
    .join('; ');
}
