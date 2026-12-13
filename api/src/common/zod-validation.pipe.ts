import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { ValidationError } from './app-error';

export interface ValidationFailure {
  code: string;
  message: string;
}

export class ZodValidationPipe<TSchema extends z.ZodType> implements PipeTransform<
  unknown,
  z.output<TSchema>
> {
  constructor(
    private readonly schema: TSchema,
    private readonly options?: ValidationFailure,
  ) {}

  transform(value: unknown): z.output<TSchema> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new ValidationError(result.error.issues, this.options?.code, this.options?.message);
    }
    return result.data;
  }
}
