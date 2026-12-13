import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { assertSeedCatalogPublishable } from './seed-catalog-check';
import { seedCatalog } from './seed-content';

const transactionTimeoutMs = 120_000;

async function main(): Promise<void> {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) throw new Error('DATABASE_URL is required');
  assertSeedCatalogPublishable();
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    await prisma.$transaction((tx) => seedCatalog(tx), {
      timeout: transactionTimeoutMs,
      maxWait: transactionTimeoutMs,
    });
    const [careers, stages, tasks] = await Promise.all([
      prisma.career.count(),
      prisma.stage.count(),
      prisma.task.count(),
    ]);
    process.stdout.write(`Catalog ready: ${careers} careers, ${stages} stages, ${tasks} tasks\n`);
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
