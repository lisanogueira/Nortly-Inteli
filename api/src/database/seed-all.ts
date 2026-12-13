import { type PasswordHasher, demoIdentity } from '../auth';
import { seedAiAndBilling } from './seed-ai-billing';
import { seedCommunity } from './seed-community';
import { seedCompetitors } from './seed-competitors';
import { seedContent } from './seed-content';
import { seedMentors } from './seed-mentors';
import { seedMentorship } from './seed-mentorship';
import { createSeedKit, onboardMentors, seedAna } from './seed-progress';
import { seedRooms } from './seed-rooms';
import { seedSettings } from './seed-settings';
import { createSocialSeedKit, type SeedPeople } from './seed-social-kit';
import { seedPassword, seedUsers } from './seed-users';
import type { Tx } from './tx';

export async function seedAll(tx: Tx, hasher: PasswordHasher, now: Date): Promise<void> {
  await seedSettings(tx, now);
  const passwordHash = await hasher.hash(seedPassword);
  await seedUsers(tx, passwordHash);
  const mentors = await seedMentors(tx, passwordHash);
  await seedContent(tx, mentors);
  const kit = createSeedKit(tx, now);
  await onboardMentors(kit, tx, mentors, now);
  await seedAna(kit, tx, now);
  const competitors = await seedCompetitors(kit, tx, passwordHash, now, mentors.length);
  const ana = await kit.users.findByEmail(tx, demoIdentity.email);
  if (!ana) throw new Error('Ana is missing');
  const people: SeedPeople = { ana: ana.id, mentors, competitors };
  const social = createSocialSeedKit(tx, kit);
  await seedMentorship(kit, social, tx, now, mentors);
  await seedCommunity(kit, social, now, people);
  await seedRooms(kit, social, now, people);
  await seedAiAndBilling(kit, tx, now, people);
}
