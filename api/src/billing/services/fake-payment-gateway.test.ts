import { FakePaymentGateway } from './fake-payment-gateway';

const base = { userId: 'u1', amountCents: 1990, idempotencyKey: 'k1' };

it('refuses the card ending in 0002', async () => {
  const gateway = new FakePaymentGateway();
  expect(await gateway.charge({ ...base, method: 'card', cardLast4: '0002' })).toEqual({
    status: 'refused',
  });
});

it('approves other cards and pix', async () => {
  const gateway = new FakePaymentGateway();
  expect(await gateway.charge({ ...base, method: 'card', cardLast4: '4242' })).toMatchObject({
    status: 'approved',
  });
  expect(await gateway.charge({ ...base, method: 'pix', cardLast4: null })).toMatchObject({
    status: 'approved',
  });
});
