import { z } from 'zod';
import { ValidationError } from './app-error';
import { ZodValidationPipe } from './zod-validation.pipe';

const schema = z.object({ name: z.string().min(1), role: z.string().default('Designer') });

it('returns the parsed value with defaults applied', () => {
  const pipe = new ZodValidationPipe(schema);
  expect(pipe.transform({ name: 'Ana' })).toEqual({ name: 'Ana', role: 'Designer' });
});

it('throws a ValidationError carrying the zod issues', () => {
  const pipe = new ZodValidationPipe(schema);
  const parsed = schema.safeParse({ name: '' });
  expect(() => pipe.transform({ name: '' })).toThrow(ValidationError);
  try {
    pipe.transform({ name: '' });
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ details: parsed.error?.issues });
  }
});

it('uses a custom code and message when given', () => {
  const pipe = new ZodValidationPipe(schema, {
    code: 'invalid_export',
    message: 'Invalid export settings',
  });
  expect(() => pipe.transform({ name: '' })).toThrow(ValidationError);
  try {
    pipe.transform({ name: '' });
  } catch (error) {
    expect(error).toMatchObject({
      status: 422,
      code: 'invalid_export',
      message: 'Invalid export settings',
    });
  }
});

it('validates route params', () => {
  expect(new ZodValidationPipe(z.string()).transform('abc')).toBe('abc');
  expect(() => new ZodValidationPipe(z.string()).transform(1)).toThrow(ValidationError);
});
