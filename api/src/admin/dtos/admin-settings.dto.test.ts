import {
  flagBodySchema,
  noticeCreateBodySchema,
  noticeUpdateBodySchema,
  partnerCreateBodySchema,
  partnerUpdateBodySchema,
} from './admin-settings.dto';

describe('partnerCreateBodySchema', () => {
  it('accepts a https url and trims the name', () => {
    expect(
      partnerCreateBodySchema.parse({ name: '  Alura  ', url: 'https://alura.com.br' }),
    ).toEqual({ name: 'Alura', url: 'https://alura.com.br' });
  });

  it('rejects http, other schemes and malformed urls', () => {
    for (const url of [
      'http://alura.com.br',
      'ftp://alura.com.br',
      'alura.com.br',
      'javascript:alert(1)',
    ]) {
      expect(partnerCreateBodySchema.safeParse({ name: 'Alura', url }).success).toBe(false);
    }
  });

  it('enforces the name length from 2 to 80', () => {
    const url = 'https://alura.com.br';
    expect(partnerCreateBodySchema.safeParse({ name: 'A', url }).success).toBe(false);
    expect(partnerCreateBodySchema.safeParse({ name: 'A'.repeat(81), url }).success).toBe(false);
    expect(partnerCreateBodySchema.safeParse({ name: 'A'.repeat(80), url }).success).toBe(true);
  });
});

describe('partnerUpdateBodySchema', () => {
  it('needs a version and at least one field', () => {
    expect(partnerUpdateBodySchema.safeParse({ version: 1 }).success).toBe(false);
    expect(partnerUpdateBodySchema.safeParse({ active: false }).success).toBe(false);
    expect(partnerUpdateBodySchema.safeParse({ active: false, version: 1 }).success).toBe(true);
  });

  it('applies the https rule to a new url', () => {
    expect(partnerUpdateBodySchema.safeParse({ url: 'http://a.dev', version: 1 }).success).toBe(
      false,
    );
  });
});

describe('flagBodySchema', () => {
  it('requires a reason of 8 to 500 characters', () => {
    expect(flagBodySchema.safeParse({ enabled: false, reason: 'curto', version: 1 }).success).toBe(
      false,
    );
    expect(
      flagBodySchema.safeParse({ enabled: false, reason: 'motivo suficiente', version: 1 }).success,
    ).toBe(true);
  });
});

describe('notice bodies', () => {
  it('limits the title to 3..100 and the text to 5..500', () => {
    const ok = { title: 'Aviso', text: 'Texto ok' };
    expect(noticeCreateBodySchema.safeParse(ok).success).toBe(true);
    expect(noticeCreateBodySchema.safeParse({ ...ok, title: 'ab' }).success).toBe(false);
    expect(noticeCreateBodySchema.safeParse({ ...ok, title: 'a'.repeat(101) }).success).toBe(false);
    expect(noticeCreateBodySchema.safeParse({ ...ok, text: 'abcd' }).success).toBe(false);
    expect(noticeCreateBodySchema.safeParse({ ...ok, text: 'a'.repeat(501) }).success).toBe(false);
  });

  it('needs a version and at least one field on update', () => {
    expect(noticeUpdateBodySchema.safeParse({ version: 1 }).success).toBe(false);
    expect(noticeUpdateBodySchema.safeParse({ title: 'Novo', version: 1 }).success).toBe(true);
  });
});
