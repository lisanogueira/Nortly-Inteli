import { newId } from '../common/ids';
import { previousWeekRange, weekRange } from '../common/sao-paulo-time';
import { completeNextTask, onboardingAnswers, phoneForIndex, type SeedKit } from './seed-progress';
import type { SeedCompetitor } from './seed-social-kit';
import type { Tx } from './tx';

const nicknames = [
  'Bia',
  'Caio',
  'Duda',
  'Enzo',
  'Fê',
  'Gui',
  'Helô',
  'Igor',
  'Juju',
  'Kauã',
  'Lia',
  'Mateus',
  'Nina',
  'Otávio',
  'Paula',
  'Rafa',
  'Sofia',
  'Téo',
  'Vivi',
  'Yuri',
];

const careerRotation = ['eixo-prova', 'eixo-perfil'];
const maxSeedTasks = 8;
const helpedStageIds = ['aritmetica-e-logica', 'funcoes-e-modelagem'];
const millisecondsPerDay = 86_400_000;

function slugOf(nickname: string): string {
  return nickname
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function lastWeekCount(index: number): number {
  return Math.max(1, 5 - Math.floor(index / 4));
}

function currentWeekCount(index: number): number {
  return Math.max(0, 3 - Math.floor(index / 6));
}

function spread(start: Date, end: Date, count: number): Date[] {
  const span = end.getTime() - start.getTime();
  return Array.from(
    { length: count },
    (_, offset) => new Date(start.getTime() + Math.round((span * (offset + 1)) / (count + 1))),
  );
}

export async function seedCompetitors(
  kit: SeedKit,
  tx: Tx,
  passwordHash: string,
  now: Date,
  firstPhoneIndex: number,
): Promise<SeedCompetitor[]> {
  const last = previousWeekRange(now);
  const current = weekRange(now);
  const onboardedAt = new Date(last.start.getTime() - millisecondsPerDay);
  const competitors: SeedCompetitor[] = [];
  for (const [index, nickname] of nicknames.entries()) {
    const careerId = careerRotation[index % careerRotation.length] ?? 'eixo-prova';
    const user = await kit.users.create(tx, {
      id: newId(),
      email: `${slugOf(nickname)}@nortly.dev`,
      name: nickname,
      provider: 'email',
      passwordHash,
      passwordChangedAt: now,
    });
    competitors.push({ id: user.id, name: nickname });
    await tx.profile.create({ data: { userId: user.id, showRanking: true } });
    await kit.writer.apply(
      tx,
      user,
      onboardingAnswers(nickname, phoneForIndex(firstPhoneIndex + index), careerId),
      onboardedAt,
    );
    const moments = [
      ...spread(last.start, last.end, lastWeekCount(index)),
      ...spread(current.start, now, currentWeekCount(index)),
    ];
    for (const at of moments.slice(0, maxSeedTasks))
      await completeNextTask(kit, tx, user.id, at, true);
    if (index % 2 === 0) await markHelpful(kit, tx, user.id, now);
  }
  return competitors;
}

async function markHelpful(kit: SeedKit, tx: Tx, userId: string, at: Date): Promise<void> {
  for (const stageId of helpedStageIds) {
    const { recommendation } = await kit.content.findStageResources(tx, stageId);
    if (recommendation) await kit.feedback.setHelped(tx, recommendation.id, userId, true, at);
  }
}
