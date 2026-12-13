import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { parseFounderArgs, runFounderBootstrap } from './seed-staff';

const outcomeMessages = {
  created: 'Founder created',
  unchanged: 'Founder already exists; nothing changed',
  mfa_reset: 'Second factor reset; recovery codes deleted and sessions revoked',
};

async function main(): Promise<void> {
  const command = parseFounderArgs(process.argv.slice(2));
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) throw new Error('DATABASE_URL is required');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const outcome = await prisma.$transaction((tx) => runFounderBootstrap(tx, command, new Date()));
    process.stdout.write(`${outcomeMessages[outcome]}: ${command.email}\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
