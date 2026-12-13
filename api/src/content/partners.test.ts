import { idleTx } from '../../test/fakes/database';
import { FakePartnerRepository } from '../../test/fakes/partner-repository';
import { Partners } from './partners';

const created = new Date('2026-10-24T10:00:00Z');
const later = new Date('2026-10-25T10:00:00Z');

function build() {
  const repository = new FakePartnerRepository();
  return { repository, partners: new Partners(repository) };
}

it('creates an active partner at version one', async () => {
  const { partners } = build();
  const partner = await partners.create(
    idleTx,
    { name: 'Alura', url: 'https://alura.com.br' },
    created,
  );
  expect(partner).toMatchObject({
    name: 'Alura',
    url: 'https://alura.com.br',
    active: true,
    version: 1,
    createdAt: created,
    materials: 0,
  });
  expect(partner.id).toMatch(/^[0-9a-z]{26}$/);
});

it('lists partners by name', async () => {
  const { partners } = build();
  await partners.create(idleTx, { name: 'Zeta', url: 'https://z.dev' }, created);
  await partners.create(idleTx, { name: 'Alfa', url: 'https://a.dev' }, created);
  expect((await partners.list(idleTx)).map((partner) => partner.name)).toEqual(['Alfa', 'Zeta']);
});

it('pauses a partner and bumps the version, returning before and after', async () => {
  const { partners } = build();
  const partner = await partners.create(idleTx, { name: 'Alfa', url: 'https://a.dev' }, created);
  const outcome = await partners.update(
    idleTx,
    partner.id,
    { active: false, expectedVersion: 1 },
    later,
  );
  expect(outcome.before).toMatchObject({ active: true, version: 1 });
  expect(outcome.after).toMatchObject({
    active: false,
    version: 2,
    updatedAt: later,
    name: 'Alfa',
  });
});

it('answers 409 stale_version with the current status', async () => {
  const { partners } = build();
  const partner = await partners.create(idleTx, { name: 'Alfa', url: 'https://a.dev' }, created);
  await partners.update(idleTx, partner.id, { active: false, expectedVersion: 1 }, later);
  await expect(
    partners.update(idleTx, partner.id, { name: 'Beta', expectedVersion: 1 }, later),
  ).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'paused' },
  });
});

it('answers 404 partner_not_found', async () => {
  const { partners } = build();
  await expect(
    partners.update(idleTx, 'missing', { active: false, expectedVersion: 1 }, later),
  ).rejects.toMatchObject({ status: 404, code: 'partner_not_found' });
});
