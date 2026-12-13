import { banBodySchema, deletionBodySchema } from './admin-user.dto';

const reason = 'Motivo suficientemente longo';

it('requires the exact BANIR confirmation', () => {
  expect(banBodySchema.safeParse({ reason, confirmation: 'BANIR', version: 1 }).success).toBe(true);
  expect(banBodySchema.safeParse({ reason, confirmation: 'banir', version: 1 }).success).toBe(
    false,
  );
  expect(banBodySchema.safeParse({ reason, version: 1 }).success).toBe(false);
});

it('requires the exact EXCLUIR confirmation', () => {
  expect(
    deletionBodySchema.safeParse({ reason, confirmation: 'EXCLUIR', version: 1 }).success,
  ).toBe(true);
  expect(deletionBodySchema.safeParse({ reason, confirmation: 'BANIR', version: 1 }).success).toBe(
    false,
  );
});
