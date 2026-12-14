import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { refreshCatalogTexts } from './seed-content';

const transactionTimeoutMs = 120_000;

async function main(): Promise<void> {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) throw new Error('DATABASE_URL is required');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const updated = await prisma.$transaction((tx) => refreshCatalogTexts(tx), {
      timeout: transactionTimeoutMs,
      maxWait: transactionTimeoutMs,
    });
    process.stdout.write(
      `Textos atualizados em ${String(updated)} tarefas. Contas e progresso não mudam.\n`,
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
