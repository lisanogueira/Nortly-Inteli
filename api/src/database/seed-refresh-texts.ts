import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { refreshCatalogTexts } from './seed-content';
import { refreshMentorTexts } from './seed-mentorship';

const transactionTimeoutMs = 120_000;

async function main(): Promise<void> {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) throw new Error('DATABASE_URL is required');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const { tasks, mentors } = await prisma.$transaction(
      async (tx) => ({
        tasks: await refreshCatalogTexts(tx),
        mentors: await refreshMentorTexts(tx),
      }),
      { timeout: transactionTimeoutMs, maxWait: transactionTimeoutMs },
    );
    process.stdout.write(
      `Textos atualizados em ${String(tasks)} tarefas e ${String(mentors)} mentores de exemplo. Contas e progresso não mudam.\n`,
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
