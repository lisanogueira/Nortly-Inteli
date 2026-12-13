import { PrismaPg } from '@prisma/adapter-pg';
import type { DatabaseService } from '../../src/database/database.service';
import { PrismaClient } from '../../src/database/generated/prisma/client';
import type { Tx } from '../../src/database/tx';

export type FakeDatabase = Pick<DatabaseService, 'transaction'>;

const idleClient = new PrismaClient({
  adapter: new PrismaPg({ connectionString: 'postgres://fake:fake@127.0.0.1:1/fake' }),
});

export function fakeDatabase(): FakeDatabase {
  return { transaction: (fn) => fn(idleClient) };
}

export const idleTx: Tx = idleClient;
