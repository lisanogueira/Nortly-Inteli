import { PrismaPg } from '@prisma/adapter-pg';
import { Argon2PasswordHasher } from '../auth/services/argon2-password-hasher';
import { PrismaClient } from './generated/prisma/client';
import { seedAll } from './seed-all';
import { assertSeedCatalogPublishable } from './seed-catalog-check';
import { assertSeedAllowed } from './seed-guard';
import { seedPassword } from './seed-users';
import type { Tx } from './tx';

const transactionTimeoutMs = 300_000;

interface TableRow {
  tablename: string;
}

function quoteIdentifier(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}

async function truncateAll(tx: Tx): Promise<void> {
  const tables = await tx.$queryRaw<TableRow[]>`
    select tablename from pg_tables
    where schemaname = 'public' and tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const names = tables.map((table) => quoteIdentifier(table.tablename)).join(', ');
  await tx.$executeRawUnsafe(`truncate table ${names} restart identity cascade`);
}

async function main(): Promise<void> {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) throw new Error('DATABASE_URL is required');
  assertSeedAllowed({
    nodeEnv: process.env['NODE_ENV'],
    databaseUrl: connectionString,
    allowRemote: process.env['SEED_ALLOW_REMOTE'] === 'true',
  });
  assertSeedCatalogPublishable();
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const hasher = new Argon2PasswordHasher();
  try {
    await prisma.$transaction(
      async (tx) => {
        await truncateAll(tx);
        await seedAll(tx, hasher, new Date());
      },
      { timeout: transactionTimeoutMs, maxWait: transactionTimeoutMs },
    );
    process.stdout.write(
      `Seed complete: ana@nortly.dev, admin@nortly.dev (decides mentor reviews), mentors (carla, rafael, julia, diego), 20 competitors @nortly.dev, live and scheduled study rooms, Ana with a saved resume analysis, Carla on the paid plan (password ${seedPassword})\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
  );
  process.exit(1);
});
