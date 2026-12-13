import { Inject, Injectable } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { ENV, type Env } from '../config/env';
import { PrismaClient } from './generated/prisma/client';
import type { Tx } from './tx';

@Injectable()
export class DatabaseService {
  private readonly client: PrismaClient;
  private ending: Promise<void> | null = null;

  constructor(@Inject(ENV) env: Pick<Env, 'DATABASE_URL'>) {
    this.client = new PrismaClient({
      adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
    });
  }

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.client.$transaction(fn);
  }

  async ping(): Promise<void> {
    await this.client.$queryRaw`select 1`;
  }

  end(): Promise<void> {
    this.ending ??= this.client.$disconnect();
    return this.ending;
  }
}
