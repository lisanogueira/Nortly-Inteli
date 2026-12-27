import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { SIMULADO_REPOSITORY, type SimuladoRepository } from './interfaces/simulado.repository';

@Injectable()
export class SimuladoFacts {
  constructor(@Inject(SIMULADO_REPOSITORY) private readonly attempts: SimuladoRepository) {}

  async hasFinished(tx: Tx, userId: string): Promise<boolean> {
    const attempts = await this.attempts.listByUser(tx, userId);
    return attempts.some((attempt) => attempt.finishedAt !== null);
  }
}
