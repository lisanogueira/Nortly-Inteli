import { InFlightAnalyses } from '../ai-tools/in-flight-analyses';
import { PrismaResumeAnalysisRepository } from '../ai-tools/repositories/prisma-resume-analysis.repository';
import { HeuristicResumeAnalyzer } from '../ai-tools/services/heuristic-resume-analyzer';
import { AnalyzeResumeUseCase } from '../ai-tools/use-cases/analyze-resume.use-case';
import { PlanUsage } from '../billing/plan-usage';
import { PrismaAiUsageRepository } from '../billing/repositories/prisma-ai-usage.repository';
import { PrismaSubscriptionRepository } from '../billing/repositories/prisma-subscription.repository';
import { FakePaymentGateway } from '../billing/services/fake-payment-gateway';
import { SubscribeUseCase } from '../billing/use-cases/subscribe.use-case';
import { FeatureFlags } from '../settings/feature-flags';
import { PrismaFeatureFlagRepository } from '../settings/repositories/prisma-feature-flag.repository';
import type { DatabaseService } from './database.service';
import type { SeedKit } from './seed-progress';
import type { SeedPeople } from './seed-social-kit';
import type { Tx } from './tx';

const resumeDaysAgo = 40;
const subscriptionDaysAgo = 10;
const seedPriceCents = 1990;
const seedCardLast4 = '4242';
const millisecondsPerDay = 86_400_000;
const carlaName = 'Carla Menezes';

const resumeText = [
  'Ana Souza - Analista administrativa em transição para Back-end',
  'Resumo: dois anos organizando processos e planilhas, agora estudando APIs com Node.js.',
  'Experiência: automatizei relatórios mensais e reduzi o tempo de fechamento em 30%.',
  'Formação: Administração. Cursos: lógica de programação, SQL e APIs REST.',
  'Projetos: API de tarefas com Node.js e PostgreSQL, publicada no GitHub.',
  'Habilidades: JavaScript, SQL, Git, HTTP.',
].join('\n');

function daysBefore(at: Date, days: number): Date {
  return new Date(at.getTime() - days * millisecondsPerDay);
}

const unusedExtractor = { extract: (): Promise<string | null> => Promise.resolve(null) };

export async function seedAiAndBilling(
  kit: SeedKit,
  tx: Tx,
  now: Date,
  people: SeedPeople,
): Promise<void> {
  const database: Pick<DatabaseService, 'transaction'> = { transaction: (fn) => fn(tx) };
  const planUsage = new PlanUsage(
    new PrismaSubscriptionRepository(),
    new PrismaAiUsageRepository(),
  );
  const analyzeResume = new AnalyzeResumeUseCase(
    database,
    new FeatureFlags(new PrismaFeatureFlagRepository()),
    planUsage,
    kit.trails,
    unusedExtractor,
    new HeuristicResumeAnalyzer(),
    new PrismaResumeAnalysisRepository(),
    kit.clock,
    new InFlightAnalyses(),
  );
  const subscribe = new SubscribeUseCase(
    database,
    new PrismaSubscriptionRepository(),
    planUsage,
    new FakePaymentGateway(),
    kit.clock,
    { PLAN_PRICE_CENTS: seedPriceCents },
  );
  const carla = people.mentors.find((mentor) => mentor.name === carlaName);
  if (!carla) throw new Error('Carla is missing');
  kit.clock.set(daysBefore(now, resumeDaysAgo));
  await analyzeResume.execute(people.ana, {
    file: null,
    text: resumeText,
    github: null,
    linkedinFile: null,
    linkedinText: null,
    jobDescription: null,
  });
  kit.clock.set(daysBefore(now, subscriptionDaysAgo));
  await subscribe.execute(carla.id, { method: 'card', cardLast4: seedCardLast4 });
  kit.clock.set(now);
}
