import { Inject, Injectable } from '@nestjs/common';
import { ConflictError } from '../common/app-error';
import { CLOCK, type Clock } from '../common/clock';
import { toJsonValue } from '../common/json';
import type { Tx } from '../database/tx';
import {
  IDEMPOTENCY_REPOSITORY,
  type IdempotencyRepository,
} from './interfaces/idempotency.repository';

export interface IdempotencyRequest {
  memberId: string;
  key: string;
  scope: string;
  payloadHash: string;
}

export interface ResponseReader<T> {
  parse(value: unknown): T;
}

@Injectable()
export class IdempotencyLedger {
  constructor(
    @Inject(IDEMPOTENCY_REPOSITORY) private readonly records: IdempotencyRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async run<T>(
    tx: Tx,
    request: IdempotencyRequest,
    fn: () => Promise<T>,
    reader: ResponseReader<T>,
  ): Promise<T> {
    await this.records.lock(tx, request.memberId, request.key);
    const stored = await this.records.find(tx, request.memberId, request.key);
    if (stored) {
      if (stored.scope !== request.scope || stored.payloadHash !== request.payloadHash) {
        throw new ConflictError(
          'idempotency_conflict',
          'Idempotency key was already used with a different request',
        );
      }
      return reader.parse(stored.response);
    }
    const response = await fn();
    await this.records.insert(tx, {
      ...request,
      response: toJsonValue(response),
      createdAt: this.clock.now(),
    });
    return response;
  }
}
