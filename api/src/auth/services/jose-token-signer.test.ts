import { JoseTokenSigner } from './jose-token-signer';

const secret = 'a-test-secret-that-is-at-least-32-chars';
const claims = { sub: 'user-1', role: 'user' } as const;

it('signs and verifies the access claims', async () => {
  const signer = new JoseTokenSigner({ JWT_SECRET: secret });
  const issued = new Date();
  const token = await signer.sign(claims, 60, issued);
  await expect(signer.verify(token)).resolves.toEqual({
    ...claims,
    issuedAt: Math.floor(issued.getTime() / 1000),
  });
});

it('keeps the admin role', async () => {
  const signer = new JoseTokenSigner({ JWT_SECRET: secret });
  const token = await signer.sign({ sub: 'user-1', role: 'admin' }, 60, new Date());
  await expect(signer.verify(token)).resolves.toMatchObject({ sub: 'user-1', role: 'admin' });
});

it('rejects an expired token', async () => {
  const signer = new JoseTokenSigner({ JWT_SECRET: secret });
  const token = await signer.sign(claims, -1, new Date());
  await expect(signer.verify(token)).resolves.toBeNull();
});

it('rejects a token signed with another secret', async () => {
  const other = new JoseTokenSigner({ JWT_SECRET: `${secret}-other` });
  const token = await other.sign(claims, 60, new Date());
  await expect(new JoseTokenSigner({ JWT_SECRET: secret }).verify(token)).resolves.toBeNull();
});

it('rejects garbage', async () => {
  const signer = new JoseTokenSigner({ JWT_SECRET: secret });
  await expect(signer.verify('not-a-jwt')).resolves.toBeNull();
});

it('rejects an unsigned token', async () => {
  const signer = new JoseTokenSigner({ JWT_SECRET: secret });
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ ...claims, exp: Math.floor(Date.now() / 1000) + 60 }),
  ).toString('base64url');
  await expect(signer.verify(`${header}.${payload}.`)).resolves.toBeNull();
});

it('signs relative to the given time', async () => {
  const signer = new JoseTokenSigner({ JWT_SECRET: secret });
  const anHourAgo = new Date(Date.now() - 3_600_000);
  await expect(signer.verify(await signer.sign(claims, 60, anHourAgo))).resolves.toBeNull();
  await expect(signer.verify(await signer.sign(claims, 7200, anHourAgo))).resolves.toMatchObject(
    claims,
  );
});
